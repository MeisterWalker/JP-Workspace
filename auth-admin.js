/* ==========================================================================
   JP Workspace - Authentication, Invite Registration & Admin Control Center
   Pure Vanilla JS (ES2022) - Zero External Dependencies
   ========================================================================== */
(() => {
  'use strict';

  const PUBLIC_SECTIONS = new Set(['home', 'about', 'testimonials', 'bank', 'bank-directory', 'phonetics', 'address-guide', 'drill', 'grammar', 'formatter', 'payroll', 'login']);
  const PRIVATE_SECTIONS = new Set([
    'notes', 'faqs', 'scripts', 'custom-notes', 'payoff', 'quote',
    'brands', 'worksheet', 'usage', 'updates', 'profile', 'member-profile', 'qa-calculator',
  ]);
  const ADMIN_SECTIONS = new Set(['admin']);
  const PENDING_ROUTE_STORAGE_KEY = 'jp_auth_pending_route';
  const AUTH_HINT_STORAGE_KEY = 'jp-workspace.auth-hint.v1';
  const AUTH_HINT_MAX_AGE_MS = 30 * 86400000;
  const BROWSER_SESSION_STORAGE_KEY = 'jp-workspace.browser-session.v1';
  const DESK_CHOICE_SESSION_KEY = 'jp-workspace.desk-chosen.v1';
  const PHONE_TOUR_DISMISS_STORAGE_KEY = 'jp-workspace.phone-tour-dismissed.v1';
  const UPDATES_SEEN_STORAGE_KEY = 'jp-workspace.updates-seen.v1';
  const UPDATES_SEEN_OWNER_STORAGE_KEY = 'jp-workspace.updates-seen-owner.v1';
  const UPDATE_POPUP_COUNTDOWN_SECONDS = 5;
  const BANNER_DISMISSED_STORAGE_KEY = 'jp-workspace.dismissed-banner-id.v1';
  const ADMIN_MOBILE_COMPANION_STORAGE_KEY = 'jp-workspace.admin-mobile-companion.v1';
  const SESSION_STARTED_STORAGE_KEY = 'jp-workspace.session-started-at.v1';
  const WELCOME_SHOWN_STORAGE_KEY = 'jp-workspace.welcome-shown.v1';
  const DAILY_GOAL_STORAGE_KEY = 'jp-workspace.daily-goal.v1';

  function readSessionValue(key) {
    try { return globalThis.sessionStorage?.getItem(key) ?? null; } catch { return null; }
  }
  function writeSessionValue(key, value) {
    try { globalThis.sessionStorage?.setItem(key, String(value)); } catch { }
  }
  function removeSessionValue(key) {
    try { globalThis.sessionStorage?.removeItem(key); } catch { }
  }
  async function requestJson(url, opts = {}) {
    const client = globalThis.JPApiClient;
    if (typeof globalThis.fetch !== 'function' || !client || typeof client.apiRequest !== 'function') {
      return { ok: false, status: 0, data: {}, response: null, error: 'API client unavailable.' };
    }
    return client.apiRequest(url, { ...opts, fetchImpl: globalThis.fetch });
  }
  const UPDATE_CATEGORY_LABELS = Object.freeze({
    feature: 'Feature',
    improvement: 'Improvement',
    fix: 'Fix',
    announcement: 'Announcement',
  });

  const PHONE_TOUR_STEPS = Object.freeze([
    Object.freeze({
      step: 1,
      targetId: 'subnav-phone',
      tag: 'Tool Bar',
      title: 'Phone Desk Tool Switcher',
      description: 'Switch between your 4 core phone call tools here: EPIC Notes (51 required templates), Customer FAQs, Quick-Read Scripts, and the Five9 Guided Worksheet. Shared references like Brand Directory and Payroll Deposit Finder are always one click away in the left sidebar.',
    }),
    Object.freeze({
      step: 2,
      targetId: 'notes-command-top-row',
      tag: 'Search & Filter',
      title: 'Template Picker & Instant Search',
      description: 'Select any notation from the Active Template dropdown, or type keywords (like ACH revoke, settlement, or bankruptcy) to filter all 51 EPIC templates in real time.',
    }),
    Object.freeze({
      step: 3,
      targetId: 'notes-browse-hero',
      tag: 'Quick Access',
      title: 'Template Shelves & Pinned Favorites',
      description: 'Use the shelf switcher to flip between Quick Launch, your Pinned stars, Recent, and Team Most Used, one shelf at a time. Star any template card below to pin it to your Pinned shelf.',
    }),
    Object.freeze({
      step: 4,
      targetId: 'sidebar-collapse-btn',
      tag: 'Layout Control',
      title: 'Collapsible Workspace Sidebar',
      description: 'Need extra horizontal room next to Five9? Click the collapse button at the top of the left sidebar anytime to shrink navigation into a compact icon bar.',
    }),
    Object.freeze({
      step: 5,
      targetId: 'customize-toggle',
      tag: 'Appearance',
      title: 'Color Themes, Fonts & Density',
      description: 'Click Style in the topbar to pick from 10 WCAG-verified color themes, switch font styles, or toggle Comfortable vs. Compact layout density.',
    }),
    Object.freeze({
      step: 6,
      targetId: 'topbar-account-btn',
      tag: 'Profile & Avatar',
      title: 'Customize Your Profile Avatar',
      description: 'Click your account pill to open Customize Avatar and choose from 15 illustrated badges or your initials, switch desks, or replay this tour anytime.',
    }),
    Object.freeze({
      step: 7,
      targetId: 'desk-updates-btn',
      tag: 'Changelog',
      title: 'Workspace Updates & Release Notes',
      description: 'Check Updates in the left sidebar whenever a notification badge appears to see new features, custom tools, and workflow improvements.',
    }),
  ]);

  const TOOL_META = Object.freeze({
    'chat-formatter': { label: 'Five9 Chat Formatter', desk: 'chat' },
    'pay-off': { label: 'Pay Off Script & Notation', desk: 'chat' },
    'pif-quote': { label: 'PIF Quote Calculator', desk: 'chat' },
    'pending-pif': { label: 'Pending Payment + PIF', desk: 'chat' },
    'skip-payment': { label: 'Skip Payment', desk: 'chat' },
    'loan-transfer': { label: 'Loan Transfer Script', desk: 'chat' },
    'loan-origination': { label: 'Loan Origination / New Terms', desk: 'chat' },
    'rescind': { label: 'Rescind Script', desk: 'chat' },
    'ach-reinstatement': { label: 'ACH Reinstatement', desk: 'chat' },
    'top-up': { label: 'Top Up Script', desk: 'chat' },
    'follow-up': { label: 'Follow Up Script', desk: 'chat' },
    'take-payment': { label: 'Take a Payment', desk: 'chat' },
    'reschedule-payment': { label: 'Reschedule Payment', desk: 'chat' },
    'payroll-deposits': { label: 'Payroll Deposit Finder', desk: 'phone' },
    'epic-notes': { label: 'EPIC Note Templates', desk: 'phone' },
    'five9-mini-note': { label: 'Five9 Worksheet Mini Pad', desk: 'phone' },
    'brand-directory': { label: 'Brand Directory', desk: 'bank' },
    'bank-directory': { label: 'Bank Directory', desk: 'bank' },
    'bank-lookup': { label: 'Bank Lookup', desk: 'bank' },
    'military-phonetics': { label: 'Military Phonetics', desk: 'bank' },
    'us-address-guide': { label: 'US Address Guide', desk: 'bank' },
    'state-lookup': { label: 'State & Area Code Lookup', desk: 'bank' },
    'agent-drill': { label: 'Agent Warmup Drill', desk: 'bank' },
    'grammar-checker': { label: 'Grammar Checker', desk: 'bank' },
    'chat-ai-summary': { label: 'Five9 AI Summary', desk: 'chat' },
    'scratchpad-epic-note': { label: 'Scratchpad EPIC Note', desk: 'phone' },
  });

  const AVATAR_CATALOG = Object.freeze([
    Object.freeze({ key: 'fox', label: 'Quiet Fox', category: 'Animal', src: 'assets/avatars/fox.png' }),
    Object.freeze({ key: 'cat', label: 'Tuxedo Cat', category: 'Animal', src: 'assets/avatars/cat.png' }),
    Object.freeze({ key: 'owl', label: 'Studio Owl', category: 'Animal', src: 'assets/avatars/owl.png' }),
    Object.freeze({ key: 'coffee', label: 'Ceramic Mug', category: 'Object', src: 'assets/avatars/coffee.png' }),
    Object.freeze({ key: 'headphones', label: 'Desk Headset', category: 'Object', src: 'assets/avatars/headphones.png' }),
    Object.freeze({ key: 'plant', label: 'Monstera Pot', category: 'Object', src: 'assets/avatars/plant.png' }),
    Object.freeze({ key: 'compass', label: 'North Rose', category: 'Sign', src: 'assets/avatars/compass.png' }),
    Object.freeze({ key: 'wave', label: 'Horizon Wave', category: 'Sign', src: 'assets/avatars/wave.png' }),
    Object.freeze({ key: 'astronaut', label: 'Cosmonaut', category: 'Character', src: 'assets/avatars/astronaut.png' }),
    Object.freeze({ key: 'robot', label: 'Tin Companion', category: 'Character', src: 'assets/avatars/robot.png' }),
    Object.freeze({ key: 'cyber-shiba', label: 'Cyber Shiba', category: '3D Character', src: 'assets/avatars/cyber-shiba.png' }),
    Object.freeze({ key: 'clay-panda', label: 'Boba Panda', category: '3D Character', src: 'assets/avatars/clay-panda.png' }),
    Object.freeze({ key: 'mecha', label: 'Chibi Mecha', category: '3D Character', src: 'assets/avatars/mecha.png' }),
    Object.freeze({ key: 'anime-mage', label: 'Starlight Mage', category: 'Anime', src: 'assets/avatars/anime-mage.png' }),
    Object.freeze({ key: 'anime-kitsune', label: 'Kitsune Shrine', category: 'Anime', src: 'assets/avatars/anime-kitsune.png' }),
  ]);
  const AVATAR_BY_KEY = new Map(AVATAR_CATALOG.map(item => [item.key, item]));

  function normalizeAvatarKey(value) {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'string') return null;
    const key = value.trim().toLowerCase();
    return AVATAR_BY_KEY.has(key) ? key : null;
  }

  function getAvatarMeta(avatarKey) {
    const key = normalizeAvatarKey(avatarKey);
    return key ? AVATAR_BY_KEY.get(key) || null : null;
  }

  function applyAvatarToElement(node, avatarKey, initials) {
    if (!node) return;
    const meta = getAvatarMeta(avatarKey);
    if (meta) {
      node.classList?.add?.('has-avatar-img');
      if (node.dataset) node.dataset.avatarKey = meta.key;
      const existingImg = typeof node.querySelector === 'function' ? node.querySelector('img.avatar-img') : null;
      if (existingImg) {
        if (existingImg.getAttribute?.('src') !== meta.src) {
          existingImg.setAttribute('src', meta.src);
        }
      } else {
        node.innerHTML = `<img class="avatar-img" src="${escapeHtml(meta.src)}" alt="" decoding="async">`;
      }
      return;
    }

    node.classList?.remove?.('has-avatar-img');
    if (node.dataset) delete node.dataset.avatarKey;
    node.textContent = initials || 'JP';
  }

  function renderAvatarMarkup(avatarKey, initials, className) {
    const meta = getAvatarMeta(avatarKey);
    if (meta) {
      return `<span class="${escapeHtml(className)} has-avatar-img" aria-hidden="true"><img class="avatar-img" src="${escapeHtml(meta.src)}" alt="" loading="lazy" decoding="async"></span>`;
    }
    return `<span class="${escapeHtml(className)}" aria-hidden="true">${escapeHtml(initials || 'JP')}</span>`;
  }

  const el = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getToolLabel(toolKey) {
    return TOOL_META[toolKey]?.label || toolKey;
  }

  function getDeskLabel(desk) {
    if (desk === 'chat') return 'Chat Desk';
    if (desk === 'phone') return 'Phone Desk';
    if (desk === 'bank') return 'Reference & Bank';
    if (desk === 'overview') return 'Overview';
    return String(desk || 'Desk');
  }

  function getNoteTitle(noteId) {
    if (!noteId) return '';
    const notes = globalThis.availableEpicNotes;
    if (Array.isArray(notes)) {
      const found = notes.find(n => n.id === noteId);
      if (found?.title) return found.title;
    }
    return noteId;
  }

  function formatRelativeOrDate(iso) {
    if (!iso) return 'Never';
    const ts = new Date(iso).getTime();
    if (!Number.isFinite(ts)) return 'Unknown';
    const diffMs = Date.now() - ts;
    if (diffMs < 0) {
      const futureSec = Math.ceil(-diffMs / 1000);
      if (futureSec < 3600) return `In ${Math.max(1, Math.ceil(futureSec / 60))}m`;
      if (futureSec < 86400) return `In ${Math.ceil(futureSec / 3600)}h`;
      const days = Math.ceil(futureSec / 86400);
      const shortDate = new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `In ${days}d (${shortDate})`;
    }
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getInitials(name, email) {
    const clean = String(name || email || 'JP').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  function isSyntheticEmail(email) {
    return /@users\.jpworkspace\.app$/i.test(String(email || '').trim());
  }

  function getPublicDisplayName(user) {
    if (!user || typeof user !== 'object') return 'Workspace User';
    return getSafePublicName(user, 'Workspace User');
  }

  function getSafePublicName(user, fallback = 'Workspace Agent') {
    if (!user || typeof user !== 'object') return fallback;
    for (const raw of [user.nickname, user.publicName, user.displayName, user.name]) {
      const clean = String(raw || '').trim().replace(/\s+/g, ' ');
      if (clean && !/[^\s@]+@[^\s@]+/.test(clean)) return clean;
    }
    return fallback;
  }

  function formatAgentTypeLabel(agentType) {
    const clean = String(agentType || '').trim().toLowerCase();
    if (clean === 'chat') return 'Chat Agent';
    if (clean === 'phone') return 'Phone Agent';
    if (clean === 'both') return 'Chat & Phone';
    return '';
  }

  function renderAgentTypeBadge(agentType, extraClass = '') {
    const clean = String(agentType || '').trim().toLowerCase();
    const label = formatAgentTypeLabel(clean);
    if (!label) return '';
    const cls = extraClass ? `agent-type-pill ${extraClass}` : 'agent-type-pill';
    return `<span class="${cls}" data-agent-type="${escapeHtml(clean)}">${escapeHtml(label)}</span>`;
  }

  async function copyTextToClipboard(text) {
    if (!text) return false;
    try {
      if (globalThis.navigator?.clipboard?.writeText) {
        await globalThis.navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body?.appendChild(ta);
        ta.select();
        const ok = document.execCommand?.('copy');
        ta.remove();
        return Boolean(ok);
      }
    } catch {
      return false;
    }
    return false;
  }

  let browserClosedLogoutPending = false;

  function readAuthHint() {
    try {
      const sessionActive = readSessionValue(BROWSER_SESSION_STORAGE_KEY) === 'active';
      const raw = readSessionValue(AUTH_HINT_STORAGE_KEY)
        || globalThis.localStorage?.getItem(AUTH_HINT_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.browserSessionBound === true && !sessionActive) {
        browserClosedLogoutPending = true;
        globalThis.localStorage?.removeItem(AUTH_HINT_STORAGE_KEY);
        removeSessionValue(AUTH_HINT_STORAGE_KEY);
        return null;
      }
      if (Number(parsed.ts) > 0 && Date.now() - Number(parsed.ts) > AUTH_HINT_MAX_AGE_MS) {
        globalThis.localStorage?.removeItem(AUTH_HINT_STORAGE_KEY);
        removeSessionValue(AUTH_HINT_STORAGE_KEY);
        return null;
      }
      const role = parsed.role === 'admin' ? 'admin' : parsed.role === 'agent' ? 'agent' : null;
      if (!role) return null;
      return {
        displayName: String(parsed.displayName || ''),
        nickname: parsed.nickname ? String(parsed.nickname) : null,
        agentType: parsed.agentType ? String(parsed.agentType) : null,
        reviewNameMode: parsed.reviewNameMode === 'full_name' ? 'full_name' : 'nickname',
        email: String(parsed.email || ''),
        role,
        avatarKey: normalizeAvatarKey(parsed.avatarKey),
      };
    } catch {
      return null;
    }
  }

  function saveAuthHint(user) {
    if (!user || !user.role) return;
    browserClosedLogoutPending = false;
    const hint = {
      displayName: String(user.displayName || ''),
      nickname: user.nickname ? String(user.nickname) : null,
      agentType: user.agentType ? String(user.agentType) : null,
      reviewNameMode: user.reviewNameMode === 'full_name' ? 'full_name' : 'nickname',
      email: String(user.email || ''),
      role: user.role === 'admin' ? 'admin' : 'agent',
      avatarKey: normalizeAvatarKey(user.avatarKey),
      browserSessionBound: true,
      ts: Date.now(),
    };
    state.sessionHint = hint;
    writeSessionValue(BROWSER_SESSION_STORAGE_KEY, 'active');
    writeSessionValue(AUTH_HINT_STORAGE_KEY, JSON.stringify(hint));
    try {
      globalThis.localStorage?.setItem(AUTH_HINT_STORAGE_KEY, JSON.stringify(hint));
    } catch {
      // Ignore storage errors
    }
  }

  function clearAuthHint() {
    state.sessionHint = null;
    removeSessionValue(BROWSER_SESSION_STORAGE_KEY);
    removeSessionValue(AUTH_HINT_STORAGE_KEY);
    try {
      globalThis.localStorage?.removeItem(AUTH_HINT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function readAdminMobileCompanionPref() {
    return readSessionValue(ADMIN_MOBILE_COMPANION_STORAGE_KEY) === 'true';
  }

  const state = {
    configured: false,
    authenticated: false,
    needsAdminBootstrap: false,
    sessionResolved: false,
    sessionHint: readAuthHint(),
    user: null,
    pendingRoute: null,
    redirectNotice: '',
    activeAuthTab: 'login',
    activeAdminTab: 'analytics',
    inviteFilter: 'all',
    userSearch: '',
    adminData: null,
    adminLoading: false,
    updates: [],
    updatesLoaded: false,
    updatesLoading: false,
    updateFilter: 'all',
    activeAnnouncement: null,
    adminMobileCompanion: readAdminMobileCompanionPref(),
    adminLivePollTimer: null,
    profileStats: null,
    profileLoading: false,
    profileWindow: 'all',
    profileTimerId: null,
    memberProfileUserId: null,
    memberProfileStats: null,
    memberProfileRequest: 0,
    memberProfileLoading: false,
    memberProfileWindow: 'all',
    memberProfileError: '',
    memberProfileReturnRoute: null,
    welcomeToastTimerId: null,
    adminUserStats: null,
    adminUserStatsWindow: 'all',
    adminUserStatsLoading: false,
    adminUserStatsError: '',
    testimonials: [],
    testimonialsStats: { total: 0, averageRating: 0, topFeature: '' },
    testimonialsHasSubmitted: false,
    myTestimonial: null,
    testimonialsLoaded: false,
    testimonialsLoading: false,
    testimonialsFeatureFilter: 'all',
    testimonialDraftRating: 0,
    avatarModalOpen: false,
    stagedAvatarKey: null,
    avatarSaving: false,
    avatarTriggerEl: null,
    deskChooserOpen: false,
    phoneTourOpen: false,
    phoneTourStepIndex: 0,
    phoneTourShownThisSession: false,
    initialized: false,
    enforceOverride: null,
  };

  function isAuthEnforced() {
    if (state.enforceOverride !== null) return state.enforceOverride;
    const proto = globalThis.location?.protocol || '';
    return proto === 'http:' || proto === 'https:';
  }

  function isAuthenticated() {
    return Boolean(state.authenticated && state.user);
  }

  function isAdmin() {
    return Boolean(state.authenticated && state.user?.role === 'admin');
  }

  function isSessionResolved() {
    return state.sessionResolved;
  }

  function isSessionPending() {
    return isAuthEnforced() && !state.sessionResolved;
  }

  function isPrivateSection(section) {
    return PRIVATE_SECTIONS.has(section);
  }

  function isAdminSection(section) {
    return ADMIN_SECTIONS.has(section);
  }

  const CHAT_DESK_SECTIONS = new Set(['payoff', 'formatter', 'chat-custom']);
  const PHONE_DESK_SECTIONS = new Set(['notes', 'faqs', 'worksheet', 'phone-scripts', 'phone-custom']);

  function formatTimeoutDurationLabel(value, unit) {
    const n = Math.max(1, Math.floor(Number(value) || 1));
    const u = String(unit || 'hour').toLowerCase();
    const labelMap = {
      hour: n === 1 ? 'hour' : 'hours',
      day: n === 1 ? 'day' : 'days',
      week: n === 1 ? 'week' : 'weeks',
      month: n === 1 ? 'month' : 'months',
      year: n === 1 ? 'year' : 'years',
    };
    return `${n} ${labelMap[u] || (n === 1 ? 'hour' : 'hours')}`;
  }

  function formatTimeoutScopeLabel(scope) {
    if (scope === 'chat') return 'Chat Desk';
    if (scope === 'phone') return 'Phone Desk';
    return 'Chat Desk & Phone Desk';
  }

  function formatTimeoutRemaining(untilIso) {
    const ms = new Date(untilIso).getTime() - Date.now();
    if (!Number.isFinite(ms) || ms <= 0) return 'Expired';
    const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
    if (totalMinutes < 60) return `${totalMinutes} ${totalMinutes === 1 ? 'minute' : 'minutes'}`;
    const totalHours = Math.floor(totalMinutes / 60);
    if (totalHours < 24) {
      const remMin = totalMinutes % 60;
      return remMin > 0
        ? `${totalHours} ${totalHours === 1 ? 'hr' : 'hrs'} ${remMin}m`
        : `${totalHours} ${totalHours === 1 ? 'hour' : 'hours'}`;
    }
    const totalDays = Math.floor(totalHours / 24);
    if (totalDays < 30) {
      const remHrs = totalHours % 24;
      return remHrs > 0
        ? `${totalDays} ${totalDays === 1 ? 'day' : 'days'} ${remHrs}h`
        : `${totalDays} ${totalDays === 1 ? 'day' : 'days'}`;
    }
    const totalMonths = Math.floor(totalDays / 30);
    if (totalMonths < 12) return `${totalMonths} ${totalMonths === 1 ? 'month' : 'months'}`;
    const totalYears = Math.floor(totalDays / 365);
    return `${totalYears} ${totalYears === 1 ? 'year' : 'years'}`;
  }

  function getActiveDeskTimeout(desk, section) {
    if (!isAuthenticated() || isAdmin()) return null;
    const t = state.user?.timeout;
    if (!t || !t.until) return null;
    const untilMs = new Date(t.until).getTime();
    if (!Number.isFinite(untilMs) || untilMs <= Date.now()) return null;

    let targetDesk = null;
    if (CHAT_DESK_SECTIONS.has(section)) targetDesk = 'chat';
    else if (PHONE_DESK_SECTIONS.has(section)) targetDesk = 'phone';
    else if (!section && (desk === 'chat' || desk === 'phone')) targetDesk = desk;

    if (!targetDesk) return null;
    if (t.scope === 'both' || t.scope === targetDesk) {
      return { ...t, targetDesk };
    }
    return null;
  }

  function openDeskTimeoutModal(timeout, attemptedDesk = '') {
    const modal = el('desk-timeout-modal');
    if (!modal || !timeout) return;
    const deskName = timeout.scope === 'both'
      ? 'Chat Desk & Phone Desk'
      : attemptedDesk === 'phone' || timeout.scope === 'phone'
        ? 'Phone Desk'
        : 'Chat Desk';
    const durationText = formatTimeoutDurationLabel(timeout.durationValue, timeout.durationUnit);
    if (el('desk-timeout-title')) el('desk-timeout-title').textContent = `${deskName} Timed Out`;
    if (el('desk-timeout-headline')) {
      el('desk-timeout-headline').textContent = `You have been timed out from ${deskName} for ${durationText}.`;
    }
    if (el('desk-timeout-remaining')) {
      el('desk-timeout-remaining').textContent = formatTimeoutRemaining(timeout.until);
    }
    if (el('desk-timeout-until')) {
      try {
        el('desk-timeout-until').textContent = new Date(timeout.until).toLocaleString();
      } catch {
        el('desk-timeout-until').textContent = String(timeout.until);
      }
    }
    const reasonEl = el('desk-timeout-reason');
    if (reasonEl) {
      if (timeout.reason) {
        reasonEl.textContent = `Admin note: ${timeout.reason}`;
        reasonEl.hidden = false;
      } else {
        reasonEl.textContent = '';
        reasonEl.hidden = true;
      }
    }
    modal.hidden = false;
    el('desk-timeout-close-btn')?.focus?.();
  }

  function closeDeskTimeoutModal() {
    if (el('desk-timeout-modal')) el('desk-timeout-modal').hidden = true;
  }

  function enforceActiveDeskTimeoutOnCurrentView({ openModal = true } = {}) {
    const router = globalThis.JPWorkspaceRouter;
    const currentDesk = router?.getCurrentDesk?.() || 'chat';
    const currentSection = router?.getCurrentSection?.() || '';
    const blocked = getActiveDeskTimeout(currentDesk, currentSection);
    if (!blocked) return false;

    if (blocked.scope === 'chat') {
      router?.routeTo?.('phone', 'notes', true);
    } else if (blocked.scope === 'phone') {
      router?.routeTo?.('chat', 'payoff', true);
    } else {
      router?.routeTo?.('chat', 'brands', true);
    }
    if (openModal) {
      openDeskTimeoutModal(blocked, blocked.targetDesk || currentDesk);
    }
    return true;
  }

  let liveAccessSyncTimer = null;
  let liveAccessSyncInFlight = false;

  async function syncLiveAccessState() {
    if (liveAccessSyncInFlight) return false;
    if (!state.authenticated || isAdmin() || !state.configured || typeof globalThis.fetch !== 'function') return false;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return false;
    liveAccessSyncInFlight = true;
    try {
      const res = await requestJson('/api/auth', {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return false;
      const data = res.data;
      if (!data || typeof data !== 'object' || !Object.keys(data).length) return false;
      if (!data.authenticated || !data.user) {
        globalThis.JPWorkspaceWipeSession?.({ resetDrillLocal: true });
        state.authenticated = false;
        state.user = null;
        state.activeAnnouncement = null;
        renderLiveAnnouncementBanner(null);
        stopAdminLiveFloorPoll();
        clearAuthHint();
        stopLiveAccessSync();
        syncLockAndTopbarUI();
        syncAuthViewShell();
        globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'login', true);
        const msg = data.reason === 'ip_mismatch'
          ? 'Session ended: unrecognized IP address or location. Contact your workspace admin to reset your trusted IP.'
          : data.reason === 'session_replaced'
            ? 'You were signed out because your account was logged in on another browser/device or signed out by an administrator.'
            : 'Your account access was updated by an administrator. Please sign in again.';
        showAccessNotice(msg);
        return true;
      }
      state.user = { ...state.user, ...data.user };
      saveAuthHint(state.user);
      if (Object.prototype.hasOwnProperty.call(data, 'activeAnnouncement')) {
        renderLiveAnnouncementBanner(data.activeAnnouncement || null);
      }
      const activeSection = globalThis.JPWorkspaceRouter?.getCurrentSection?.() || '';
      if (activeSection === 'admin' && state.user?.role === 'admin') {
        renderAdminLiveFloor();
      }
      return enforceActiveDeskTimeoutOnCurrentView({ openModal: true });
    } catch {
      return false;
    } finally {
      liveAccessSyncInFlight = false;
    }
  }

  function startLiveAccessSync() {
    if (liveAccessSyncTimer || !state.authenticated || isAdmin() || !state.configured) return;
    if (typeof setInterval !== 'function') return;
    liveAccessSyncTimer = setInterval(() => {
      syncLiveAccessState();
    }, 15000);
    if (typeof liveAccessSyncTimer?.unref === 'function') {
      liveAccessSyncTimer.unref();
    }
  }

  function stopLiveAccessSync() {
    if (liveAccessSyncTimer) {
      clearInterval(liveAccessSyncTimer);
      liveAccessSyncTimer = null;
    }
  }

  function canAccessSection(section) {
    if (!isAuthEnforced()) return true;
    if (PUBLIC_SECTIONS.has(section)) return true;
    if (ADMIN_SECTIONS.has(section)) return isAdmin();
    return isAuthenticated();
  }

  function setPendingRoute(desk, section, noticeText = '') {
    if (!section || section === 'login' || (PUBLIC_SECTIONS.has(section) && !noticeText)) return;
    const route = { desk: desk || 'chat', section };
    state.pendingRoute = route;
    writeSessionValue(PENDING_ROUTE_STORAGE_KEY, JSON.stringify(route));
    if (noticeText) {
      state.redirectNotice = noticeText;
    } else if (section === 'admin') {
      state.redirectNotice = 'Sign in with your administrator account to open the Admin Control Center.';
    } else if (desk === 'phone' || ['notes', 'faqs', 'brands', 'payroll', 'worksheet'].includes(section)) {
      state.redirectNotice = 'Sign in to access Phone Desk tools and workflows.';
    } else {
      state.redirectNotice = 'Sign in to access Chat Desk tools and workflows.';
    }
    syncRedirectNotice();
  }

  function readStoredPendingRoute() {
    if (state.pendingRoute) return state.pendingRoute;
    try {
      const raw = readSessionValue(PENDING_ROUTE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.section === 'string') {
        return { desk: parsed.desk || 'chat', section: parsed.section };
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  }

  function clearPendingRoute() {
    state.pendingRoute = null;
    state.redirectNotice = '';
    removeSessionValue(PENDING_ROUTE_STORAGE_KEY);
    syncRedirectNotice();
  }

  function consumePendingRoute() {
    const route = readStoredPendingRoute();
    clearPendingRoute();
    return route;
  }

  function syncRedirectNotice() {
    const banner = el('auth-redirect-notice');
    if (!banner) return;
    if (state.redirectNotice) {
      banner.textContent = state.redirectNotice;
      banner.hidden = false;
    } else {
      banner.textContent = '';
      banner.hidden = true;
    }
  }

  function setAuthAlert(message, tone = 'error') {
    const alertEl = el('auth-alert');
    if (!alertEl) return;
    if (!message) {
      alertEl.textContent = '';
      alertEl.hidden = true;
      delete alertEl.dataset.tone;
      return;
    }
    alertEl.dataset.tone = tone;
    alertEl.textContent = message;
    alertEl.hidden = false;
  }

  function showAccessNotice(message) {
    setAuthAlert(message, 'error');
    const toast = el('pif-transfer-toast');
    if (toast && message) {
      toast.className = 'pif-transfer-toast show toast-warning';
      toast.textContent = message;
      setTimeout(() => toast.classList?.remove('show'), 4200);
    }
  }

  function parseInviteFromUrl() {
    try {
      const searchParams = new URLSearchParams(globalThis.location?.search || '');
      const fromSearch = searchParams.get('invite');
      if (fromSearch) return fromSearch.trim().toUpperCase();

      const rawHash = String(globalThis.location?.hash || '');
      const qIdx = rawHash.indexOf('?');
      if (qIdx >= 0) {
        const hashParams = new URLSearchParams(rawHash.slice(qIdx + 1));
        const fromHash = hashParams.get('invite');
        if (fromHash) return fromHash.trim().toUpperCase();
      }
    } catch {
      // Ignore invalid query strings
    }
    return '';
  }

  function setAuthTab(tab, options = {}) {
    const nextTab = tab === 'register' ? 'register' : 'login';
    state.activeAuthTab = nextTab;

    const loginTab = el('auth-tab-login');
    const regTab = el('auth-tab-register');
    const loginForm = el('auth-login-form');
    const regForm = el('auth-register-form');
    const sliderCard = el('auth-slider-card');

    // The sliding overlay animates via a single class; forms stay rendered
    // (never `hidden`) so CSS transitions can run. The covered form is made
    // inert + aria-hidden so keyboard and screen readers skip it.
    sliderCard?.classList?.toggle('is-register-mode', nextTab === 'register');

    if (loginTab) {
      loginTab.classList.toggle('active', nextTab === 'login');
      loginTab.setAttribute('aria-pressed', nextTab === 'login' ? 'true' : 'false');
    }
    if (regTab) {
      regTab.classList.toggle('active', nextTab === 'register');
      regTab.setAttribute('aria-pressed', nextTab === 'register' ? 'true' : 'false');
    }
    setAuthFormActive(loginForm, nextTab === 'login');
    setAuthFormActive(regForm, nextTab === 'register');

    if (!options.preserveAlert) {
      setAuthAlert('');
    }

    // Desktop: the clicked overlay button slides out of view, so hand focus to
    // the revealed form. Stacked layout keeps the switcher visible (no
    // keyboard pop-up on phones), so focus stays on the button there.
    const stacked = Boolean(globalThis.matchMedia?.('(max-width: 820px)')?.matches);
    if (options.focus && !stacked) {
      let target = el('auth-login-email');
      if (nextTab === 'register') {
        const invite = el('auth-reg-invite');
        target = invite && !invite.value ? invite : el('auth-reg-name');
      }
      target?.focus?.({ preventScroll: true });
    }
  }

  function setAuthFormActive(form, active) {
    if (!form) return;
    form.hidden = false;
    form.inert = !active;
    form.setAttribute?.('aria-hidden', active ? 'false' : 'true');
  }

  function syncAuthViewShell() {
    const checkingShell = el('auth-checking-shell');
    const splitShell = el('auth-split-shell');
    const shouldHoldForCheck = isSessionPending() && (Boolean(state.sessionHint) || Boolean(state.pendingRoute));
    if (checkingShell) checkingShell.hidden = !shouldHoldForCheck;
    if (splitShell) splitShell.hidden = shouldHoldForCheck;
    if (!shouldHoldForCheck || state.sessionResolved) {
      if (typeof document !== 'undefined') {
        document.documentElement?.classList?.remove?.('jp-prepaint-auth-restoring');
      }
    }
  }

  function syncLockAndTopbarUI() {
    const enforced = isAuthEnforced();
    const authed = isAuthenticated();
    const admin = isAdmin();
    const icePreview = el('formatter-ice-preview');
    if (icePreview) icePreview.hidden = !admin;
    if (!admin && globalThis.JPHolidayAFK?.getState?.().lockedUntilEsc) {
      globalThis.JPHolidayAFK.dismiss();
    }
    if (!admin) {
      delete state.memberProfileStats?.adminIdentity;
      renderMemberProfileIdentity();
    }
    const pendingHint = !state.sessionResolved ? state.sessionHint : null;
    const uiAuthed = authed || Boolean(pendingHint);
    const uiAdmin = admin || Boolean(pendingHint && pendingHint.role === 'admin');
    const uiUser = authed ? state.user : pendingHint;
    const locked = enforced && !uiAuthed;

    const phoneBtn = el('desk-phone-btn');
    if (phoneBtn) {
      phoneBtn.dataset.locked = locked ? 'true' : 'false';
      phoneBtn.title = locked ? 'Sign in required for Phone Desk' : 'Switch to Phone Desk';
    }

    const chatBtn = el('desk-chat-btn');
    if (chatBtn) {
      chatBtn.dataset.locked = locked ? 'true' : 'false';
      chatBtn.title = locked ? 'Sign in required for Chat Desk' : 'Switch to Chat Desk';
    }

    const brandsBtn = el('desk-brands-btn');
    if (brandsBtn) {
      brandsBtn.dataset.locked = locked ? 'true' : 'false';
      brandsBtn.title = locked ? 'Sign in required for Brand Directory' : 'Brand Routing Directory (8 Brands)';
    }

    const payrollBtn = el('desk-payroll-btn');
    if (payrollBtn) {
      payrollBtn.dataset.locked = locked ? 'true' : 'false';
      payrollBtn.title = locked ? 'Sign in required for Payroll Deposit Finder' : 'DecisionLogic Payroll Deposit Finder';
    }

    const stateLookupBtn = el('desk-state-lookup-btn');
    if (stateLookupBtn) {
      stateLookupBtn.dataset.locked = locked ? 'true' : 'false';
      stateLookupBtn.title = locked ? 'Sign in required for State & Local Time Lookup' : 'US State Lending Eligibility, Area Codes & Live Local Time';
    }

    const homeNavBtn = el('desk-home-btn');
    if (homeNavBtn) {
      homeNavBtn.hidden = uiAuthed;
    }

    const cmdHomeItem = el('cmd-item-home');
    if (cmdHomeItem) {
      cmdHomeItem.hidden = uiAuthed;
    }

    const sidebarAccountGroup = el('sidebar-account-group');
    if (sidebarAccountGroup) {
      sidebarAccountGroup.hidden = !uiAuthed;
    }

    globalThis.JPGrammarStudio?.syncAuthLock?.();

    const profileNavBtn = el('desk-profile-btn');
    if (profileNavBtn) {
      profileNavBtn.hidden = !uiAuthed;
    }

    const cmdProfileItem = el('cmd-item-profile');
    if (cmdProfileItem) {
      cmdProfileItem.hidden = !uiAuthed;
    }

    const updatesNavBtn = el('desk-updates-btn');
    if (updatesNavBtn) {
      updatesNavBtn.hidden = !uiAuthed;
    }

    const cmdUpdatesItem = el('cmd-item-updates');
    if (cmdUpdatesItem) {
      cmdUpdatesItem.hidden = !uiAuthed;
    }

    const updatesOpenAdminBtn = el('updates-open-admin-btn');
    if (updatesOpenAdminBtn) {
      updatesOpenAdminBtn.hidden = !uiAdmin;
    }

    const adminNavBtn = el('desk-admin-btn');
    if (adminNavBtn) {
      adminNavBtn.hidden = !uiAdmin;
    }

    const cmdAdminItem = el('cmd-item-admin');
    if (cmdAdminItem) {
      cmdAdminItem.hidden = !uiAdmin;
    }

    if (!uiAuthed && el('desk-updates-dot')) {
      el('desk-updates-dot').hidden = true;
    }

    const topLoginBtn = el('topbar-login-btn');
    if (topLoginBtn) {
      topLoginBtn.hidden = uiAuthed;
    }
    globalThis.JPHomeShowcase?.syncShellMode?.({
      authenticated: uiAuthed,
      section: globalThis.JPWorkspaceRouter?.getCurrentSection?.()
    });

    const accountWrap = el('topbar-account-wrap');
    if (accountWrap) {
      accountWrap.hidden = !uiAuthed;
    }

    const accountAdminBtn = el('topbar-account-admin-btn');
    if (accountAdminBtn) {
      accountAdminBtn.hidden = !uiAdmin;
    }

    if (uiAuthed && uiUser) {
      const publicName = getPublicDisplayName(uiUser);
      const initials = getInitials(publicName, isSyntheticEmail(uiUser.email) ? '' : uiUser.email);
      const avatarKey = normalizeAvatarKey(uiUser.avatarKey);
      const popoverSub = isSyntheticEmail(uiUser.email)
        ? (uiUser.displayName || (uiUser.nickname ? `@${uiUser.nickname}` : ''))
        : (uiUser.email || '');
      if (el('topbar-avatar')) applyAvatarToElement(el('topbar-avatar'), avatarKey, initials);
      if (el('account-popover-avatar')) applyAvatarToElement(el('account-popover-avatar'), avatarKey, initials);
      if (el('topbar-account-name')) el('topbar-account-name').textContent = publicName;
      if (el('topbar-role-tag')) el('topbar-role-tag').textContent = uiAdmin ? 'Admin' : 'Agent';
      if (el('account-popover-name')) el('account-popover-name').textContent = publicName;
      if (el('account-popover-email')) el('account-popover-email').textContent = popoverSub;
      if (el('account-popover-role')) el('account-popover-role').textContent = uiAdmin ? 'Administrator' : 'Operations Agent';
    } else {
      if (el('topbar-avatar')) applyAvatarToElement(el('topbar-avatar'), null, 'JP');
      if (el('account-popover-avatar')) applyAvatarToElement(el('account-popover-avatar'), null, 'JP');
    }

    const bootstrapNote = el('auth-bootstrap-note');
    if (bootstrapNote) {
      bootstrapNote.hidden = !state.needsAdminBootstrap;
    }

    const badge = el('auth-access-badge');
    if (badge) {
      if (state.needsAdminBootstrap) {
        badge.textContent = 'Admin Setup Ready';
      } else if (enforced && !state.configured && state.sessionResolved) {
        badge.textContent = 'Supabase Env Pending';
      } else {
        badge.textContent = 'Invite-Only Access';
      }
    }
  }

  function closeAccountPopover() {
    const pop = el('topbar-account-popover');
    const btn = el('topbar-account-btn');
    if (pop) pop.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function setAvatarAlert(msg = '') {
    const alertEl = el('avatar-picker-alert');
    if (!alertEl) return;
    if (!msg) {
      alertEl.hidden = true;
      alertEl.textContent = '';
      return;
    }
    alertEl.hidden = false;
    alertEl.textContent = msg;
  }

  function syncAvatarModalPreview() {
    const user = state.user || state.sessionHint;
    const initials = getInitials(user?.displayName, user?.email);
    const preview = el('avatar-modal-preview');
    if (preview) {
      applyAvatarToElement(preview, state.stagedAvatarKey, initials);
    }
    const resetBtn = el('avatar-reset-initials-btn');
    if (resetBtn) {
      resetBtn.classList?.toggle?.('is-selected', state.stagedAvatarKey === null);
      resetBtn.setAttribute?.('aria-pressed', state.stagedAvatarKey === null ? 'true' : 'false');
    }
  }

  function syncAvatarModalSelectionUI() {
    const grid = el('avatar-picker-grid');
    if (!grid || typeof grid.querySelectorAll !== 'function') return;
    const cards = grid.querySelectorAll('[data-avatar-key]');
    const focusKey = state.stagedAvatarKey || AVATAR_CATALOG[0]?.key || '';
    cards.forEach(card => {
      const key = card.dataset?.avatarKey || card.getAttribute?.('data-avatar-key') || '';
      const isSelected = Boolean(state.stagedAvatarKey && key === state.stagedAvatarKey);
      const isFocusable = key === focusKey;
      card.setAttribute?.('aria-checked', isSelected ? 'true' : 'false');
      card.setAttribute?.('tabindex', isFocusable ? '0' : '-1');
      card.classList?.toggle?.('is-selected', isSelected);
    });
  }

  function renderAvatarPickerGrid() {
    const grid = el('avatar-picker-grid');
    if (!grid) return;
    const existingCount = typeof grid.querySelectorAll === 'function'
      ? grid.querySelectorAll('[data-avatar-key]').length
      : 0;
    if (existingCount === AVATAR_CATALOG.length) {
      syncAvatarModalSelectionUI();
      return;
    }

    const focusKey = state.stagedAvatarKey || AVATAR_CATALOG[0]?.key || '';
    grid.innerHTML = AVATAR_CATALOG.map(item => {
      const isSelected = Boolean(state.stagedAvatarKey && item.key === state.stagedAvatarKey);
      const isFocusable = item.key === focusKey;
      return `
        <button
          type="button"
          class="avatar-choice-card${isSelected ? ' is-selected' : ''}"
          role="radio"
          aria-checked="${isSelected ? 'true' : 'false'}"
          tabindex="${isFocusable ? '0' : '-1'}"
          data-avatar-key="${escapeHtml(item.key)}"
        >
          <span class="avatar-choice-thumb" aria-hidden="true">
            <img class="avatar-img" src="${escapeHtml(item.src)}" alt="" decoding="async">
          </span>
          <span class="avatar-choice-label">${escapeHtml(item.label)}</span>
          <span class="avatar-choice-cat">${escapeHtml(item.category)}</span>
        </button>`;
    }).join('');
  }

  function selectStagedAvatar(nextKey, { focusCard = false } = {}) {
    state.stagedAvatarKey = normalizeAvatarKey(nextKey);
    renderAvatarPickerGrid();
    syncAvatarModalPreview();
    if (focusCard && state.stagedAvatarKey) {
      const card = el('avatar-picker-grid')?.querySelector?.(`[data-avatar-key="${state.stagedAvatarKey}"]`);
      card?.focus?.();
    }
  }

  function openAvatarPickerModal(triggerEl) {
    if (!isAuthenticated()) return;
    closeAccountPopover();
    state.avatarTriggerEl = triggerEl || el('topbar-account-btn') || null;
    state.stagedAvatarKey = normalizeAvatarKey(state.user?.avatarKey);
    state.avatarModalOpen = true;
    setAvatarAlert('');
    renderAvatarPickerGrid();
    syncAvatarModalPreview();

    const modal = el('avatar-picker-modal');
    if (modal) modal.hidden = false;

    const targetCard = state.stagedAvatarKey
      ? el('avatar-picker-grid')?.querySelector?.(`[data-avatar-key="${state.stagedAvatarKey}"]`)
      : el('avatar-picker-grid')?.querySelector?.('[data-avatar-key]');
    targetCard?.focus?.();
  }

  function closeAvatarPickerModal({ restoreFocus = true } = {}) {
    state.avatarModalOpen = false;
    const modal = el('avatar-picker-modal');
    if (modal) modal.hidden = true;
    setAvatarAlert('');

    if (restoreFocus) {
      const pop = el('topbar-account-popover');
      const trig = state.avatarTriggerEl;
      const fallbackBtn = el('topbar-account-btn');
      if (trig && typeof trig.focus === 'function' && (!pop || !pop.hidden || !pop.contains?.(trig))) {
        trig.focus();
      } else {
        fallbackBtn?.focus?.();
      }
    }
    state.avatarTriggerEl = null;
  }

  function syncAdminCachedAvatars(updatedUser) {
    if (!state.adminData || !updatedUser?.id) return;
    const cleanAvatar = normalizeAvatarKey(updatedUser.avatarKey);
    if (Array.isArray(state.adminData.users)) {
      state.adminData.users.forEach(u => {
        if (u.id === updatedUser.id) u.avatarKey = cleanAvatar;
      });
      renderUsersTable();
    }
    if (Array.isArray(state.adminData.analytics?.recentEvents)) {
      state.adminData.analytics.recentEvents.forEach(ev => {
        if (ev.userId === updatedUser.id) ev.avatarKey = cleanAvatar;
      });
      renderRecentFeed(state.adminData.analytics.recentEvents);
    }
  }

  async function saveSelectedAvatar() {
    if (!isAuthenticated() || state.avatarSaving || typeof globalThis.fetch !== 'function') return null;
    const saveBtn = el('avatar-modal-save');
    state.avatarSaving = true;
    setAvatarAlert('');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';
    }

    try {
      const res = await requestJson('/api/auth', {
        method: 'POST',
        body: {
          action: 'update-profile',
          avatarKey: state.stagedAvatarKey,
        },
      });
      const data = res.data;
      if (!res.ok || !data?.user) {
        setAvatarAlert(data?.error || 'Unable to save avatar selection right now.');
        return null;
      }

      state.user = data.user;
      saveAuthHint(state.user);
      if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

      syncLockAndTopbarUI();
      syncAdminCachedAvatars(state.user);
      if (state.profileStats?.profile) {
        state.profileStats.profile.avatarKey = state.user.avatarKey || null;
      }
      renderProfileView();
      globalThis.JPUsage?.refresh?.();
      if (state.testimonialsLoaded) {
        loadTestimonials();
      }
      closeAvatarPickerModal({ restoreFocus: true });
      return state.user;
    } catch {
      setAvatarAlert('Network error while saving your avatar. Please try again.');
      return null;
    } finally {
      state.avatarSaving = false;
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Avatar';
      }
    }
  }

  function toggleAccountPopover() {
    const pop = el('topbar-account-popover');
    const btn = el('topbar-account-btn');
    if (!pop || !btn) return;
    const willOpen = Boolean(pop.hidden);
    pop.hidden = !willOpen;
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  }

  function onViewShown(section) {
    if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

    syncLockAndTopbarUI();

    if (section === 'login') {
      syncAuthViewShell();
      const invite = parseInviteFromUrl();
      const baseHash = String(globalThis.location?.hash || '').split('?')[0];
      if (invite) {
        setAuthTab('register', { preserveAlert: true });
        const inviteInput = el('auth-reg-invite');
        if (inviteInput && !inviteInput.value) {
          inviteInput.value = invite;
        }
        state.redirectNotice = 'Invitation code detected from your link. Complete your profile below to activate access.';
      } else if (baseHash === '#register') {
        setAuthTab('register', { preserveAlert: true });
      } else {
        setAuthTab(state.activeAuthTab || 'login', { preserveAlert: true });
      }
      syncRedirectNotice();
    }

    if (section === 'profile') {
      ensureSessionStartedAt();
      renderProfileView();
      loadProfileStats();
      startProfileSessionTimer();
    } else {
      stopProfileSessionTimer();
    }

    if (section === 'member-profile') {
      loadMemberProfileStats();
    } else if (state.memberProfileUserId) {
      state.memberProfileRequest += 1;
      state.memberProfileLoading = false;
      delete state.memberProfileStats?.adminIdentity;
      renderMemberProfileIdentity();
    }

    if (section === 'updates') {
      loadUpdates().then(() => markUpdatesSeen());
    }

    if (section === 'testimonials') {
      renderTestimonials();
      loadTestimonials();
    }

    if (section === 'admin') {
      loadAdminDashboard();
      renderAdminLiveFloor();
      setAdminMobileCompanion(state.adminMobileCompanion, { persist: false });
      startAdminLiveFloorPoll();
      globalThis.JPUsage?.refresh?.();
    } else {
      stopAdminLiveFloorPoll();
    }

    if (
      section === 'notes' &&
      isAuthenticated() &&
      !state.deskChooserOpen &&
      !state.phoneTourOpen &&
      !state.phoneTourShownThisSession &&
      !isPhoneTourDismissed()
    ) {
      startPhoneDeskTour();
    }
  }

  function getUserScopedPhoneTourKey() {
    const uid = state.user?.id || state.user?.email || '';
    return uid ? `${PHONE_TOUR_DISMISS_STORAGE_KEY}:${uid}` : PHONE_TOUR_DISMISS_STORAGE_KEY;
  }

  function isPhoneTourDismissed() {
    try {
      if (globalThis.localStorage?.getItem(PHONE_TOUR_DISMISS_STORAGE_KEY) === '1') return true;
      const scoped = getUserScopedPhoneTourKey();
      if (scoped && globalThis.localStorage?.getItem(scoped) === '1') return true;
    } catch {
      // Ignore storage errors
    }
    return false;
  }

  function setPhoneTourDismissed(dismissed = true) {
    try {
      const scoped = getUserScopedPhoneTourKey();
      if (dismissed) {
        globalThis.localStorage?.setItem(PHONE_TOUR_DISMISS_STORAGE_KEY, '1');
        if (scoped) globalThis.localStorage?.setItem(scoped, '1');
      } else {
        globalThis.localStorage?.removeItem(PHONE_TOUR_DISMISS_STORAGE_KEY);
        if (scoped) globalThis.localStorage?.removeItem(scoped);
      }
    } catch {
      // Ignore storage errors
    }
  }

  function openDeskChooserModal() {
    if (!isAuthenticated()) return;
    closeAccountPopover();
    closePhoneDeskTour({ dismissForever: false });
    state.deskChooserOpen = true;
    const modal = el('desk-chooser-modal');
    if (modal) modal.hidden = false;
    el('desk-choice-phone-btn')?.focus?.();
  }

  function closeDeskChooserModal() {
    state.deskChooserOpen = false;
    const modal = el('desk-chooser-modal');
    if (modal) modal.hidden = true;
  }

  function chooseDesk(desk) {
    const targetDesk = desk === 'phone' ? 'phone' : 'chat';
    closeDeskChooserModal();
    writeSessionValue(DESK_CHOICE_SESSION_KEY, targetDesk);
    const router = globalThis.JPWorkspaceRouter;
    if (targetDesk === 'phone') {
      router?.routeTo?.('phone', 'notes', true);
      if (!isPhoneTourDismissed() && !getActiveDeskTimeout('phone', 'notes')) {
        startPhoneDeskTour({ force: false });
      }
    } else {
      router?.routeTo?.('chat', 'payoff', true);
    }
  }

  function clearPhoneTourHighlights() {
    const ids = [
      'subnav-phone',
      'subnav-container',
      'notes-command-top-row',
      'notes-browse-hero',
      'notes-browse-view',
      'sidebar-collapse-btn',
      'customize-toggle',
      'topbar-account-btn',
      'desk-updates-btn',
      'workspace-sidebar',
      'notesview',
    ];
    ids.forEach(id => {
      const node = el(id);
      node?.classList?.remove?.('is-tour-highlighted', 'has-tour-highlight');
    });
  }

  function renderPhoneTourStep() {
    const total = PHONE_TOUR_STEPS.length;
    const idx = Math.max(0, Math.min(total - 1, Number(state.phoneTourStepIndex) || 0));
    state.phoneTourStepIndex = idx;
    const stepObj = PHONE_TOUR_STEPS[idx];

    clearPhoneTourHighlights();

    if (stepObj.targetId === 'notes-browse-hero' && el('notes-browse-view')?.hidden) {
      el('btn-notes-back-browse')?.click?.();
    }

    const target = el(stepObj.targetId);
    if (target) {
      target.classList?.add?.('is-tour-highlighted');
      if (stepObj.targetId === 'notes-browse-hero') {
        el('notes-browse-view')?.classList?.add?.('has-tour-highlight');
      }
      target.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    }

    const card = el('phone-tour-card');
    if (card) {
      if (card.dataset) card.dataset.tourStep = String(stepObj.step);
      card.setAttribute?.('data-tour-step', String(stepObj.step));
    }

    if (el('phone-tour-step-badge')) {
      el('phone-tour-step-badge').textContent = `Step ${idx + 1} of ${total}`;
    }
    if (el('phone-tour-target-tag')) {
      el('phone-tour-target-tag').textContent = stepObj.tag;
    }
    if (el('phone-tour-title')) {
      el('phone-tour-title').textContent = stepObj.title;
    }
    if (el('phone-tour-desc')) {
      el('phone-tour-desc').textContent = stepObj.description;
    }
    if (el('phone-tour-dots')) {
      el('phone-tour-dots').innerHTML = PHONE_TOUR_STEPS.map((_, i) => (
        `<button type="button" class="phone-tour-dot${i === idx ? ' is-active' : i < idx ? ' is-done' : ''}" data-tour-idx="${i}" aria-label="Go to step ${i + 1}"></button>`
      )).join('');
    }
    const prevBtn = el('phone-tour-prev-btn');
    if (prevBtn) {
      prevBtn.disabled = idx === 0;
    }
    const nextBtn = el('phone-tour-next-btn');
    if (nextBtn) {
      nextBtn.textContent = idx === total - 1 ? 'Finish Guide' : 'Next';
    }
  }

  function startPhoneDeskTour({ force = false } = {}) {
    if (!force && isPhoneTourDismissed()) return false;
    const overlay = el('phone-tour-overlay');
    if (!overlay) return false;
    closeAccountPopover();
    closeDeskChooserModal();

    const router = globalThis.JPWorkspaceRouter;
    const currentSection = router?.getCurrentSection?.() || '';
    if (currentSection !== 'notes') {
      router?.routeTo?.('phone', 'notes', true);
    }

    state.phoneTourOpen = true;
    state.phoneTourShownThisSession = true;
    state.phoneTourStepIndex = 0;
    const neverCheckbox = el('phone-tour-never-again');
    if (neverCheckbox) {
      neverCheckbox.checked = isPhoneTourDismissed();
    }
    overlay.hidden = false;
    renderPhoneTourStep();
    el('phone-tour-next-btn')?.focus?.();
    return true;
  }

  function nextPhoneTourStep() {
    if (!state.phoneTourOpen) return;
    if (state.phoneTourStepIndex < PHONE_TOUR_STEPS.length - 1) {
      state.phoneTourStepIndex += 1;
      renderPhoneTourStep();
    } else {
      closePhoneDeskTour({ dismissForever: false });
    }
  }

  function prevPhoneTourStep() {
    if (!state.phoneTourOpen) return;
    if (state.phoneTourStepIndex > 0) {
      state.phoneTourStepIndex -= 1;
      renderPhoneTourStep();
    }
  }

  function closePhoneDeskTour({ dismissForever = false } = {}) {
    const neverChecked = Boolean(el('phone-tour-never-again')?.checked);
    if (dismissForever || neverChecked) {
      setPhoneTourDismissed(true);
    }
    state.phoneTourOpen = false;
    clearPhoneTourHighlights();
    const overlay = el('phone-tour-overlay');
    if (overlay) overlay.hidden = true;
    maybeShowUnreadUpdatePopup();
  }

  async function initSession() {
    if (!isAuthEnforced() || typeof globalThis.fetch !== 'function') {
      state.sessionResolved = true;
      if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

    syncLockAndTopbarUI();
      syncAuthViewShell();
      return state;
    }

    if (browserClosedLogoutPending) {
      browserClosedLogoutPending = false;
      try {
        await requestJson('/api/auth', {
          method: 'POST',
          body: { action: 'logout' },
        });
      } catch {
        // Ignore network errors during automatic browser-close sign-out
      }
      state.configured = true;
      state.authenticated = false;
      state.user = null;
      state.sessionResolved = true;
      clearAuthHint();
      if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

    syncLockAndTopbarUI();
      syncAuthViewShell();
      const router = globalThis.JPWorkspaceRouter;
      const currentSection = router?.getCurrentSection?.() || '';
      if (isPrivateSection(currentSection) || isAdminSection(currentSection)) {
        const currentDesk = router?.getCurrentDesk?.() || 'chat';
        setPendingRoute(currentDesk, currentSection);
        router?.routeTo?.(currentDesk, 'login', false);
      }
      return state;
    }

    try {
      const res = await requestJson('/api/auth', {
        method: 'GET',
        cache: 'no-store',
      });
      const data = res.data;
      state.configured = Boolean(data.configured);
      state.authenticated = Boolean(data.authenticated && data.user);
      state.needsAdminBootstrap = Boolean(data.needsAdminBootstrap);
      state.user = data.user || null;
      state.activeAnnouncement = state.authenticated ? (data.activeAnnouncement || null) : null;
      state.sessionResolved = true;
      if (state.authenticated && state.user) {
        saveAuthHint(state.user);
      } else {
        clearAuthHint();
      }
    } catch {
      state.sessionResolved = true;
    }

    if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

    syncLockAndTopbarUI();
    syncAuthViewShell();
    renderLiveAnnouncementBanner(state.authenticated ? state.activeAnnouncement : null);
    globalThis.JPGrammarStudio?.syncAuthLock?.();
    globalThis.JPUsage?.refresh?.();

    const router = globalThis.JPWorkspaceRouter;
    const currentSection = router?.getCurrentSection?.() || '';

    if (currentSection === 'testimonials' && state.testimonialsLoaded) renderTestimonials();

    if (state.authenticated) {
      ensureSessionStartedAt();
      showWelcomeBackToast(state.user, { force: false });
      loadUpdates({ silent: currentSection !== 'updates' });
      const pending = consumePendingRoute();
      if (pending) {
        if (canAccessSection(pending.section)) {
          router?.routeTo?.(pending.desk, pending.section, false);
        } else {
          router?.routeTo?.('chat', 'payoff', false);
        }
      } else if (currentSection === 'login' || currentSection === 'home') {
        router?.routeTo?.('chat', 'payoff', false);
        try {
          if (globalThis.history?.replaceState && globalThis.location && globalThis.location.hash !== '#pay-off') {
            globalThis.history.replaceState(null, '', '#pay-off');
          }
        } catch { }
      } else if (currentSection === 'profile') {
        renderProfileView();
        loadProfileStats();
        startProfileSessionTimer();
      } else if (currentSection === 'updates') {
        markUpdatesSeen();
      } else if (currentSection === 'admin' && isAdmin()) {
        loadAdminDashboard();
      } else if (currentSection === 'admin' && !isAdmin()) {
        router?.routeTo?.('chat', 'home', false);
      }
      enforceActiveDeskTimeoutOnCurrentView({ openModal: true });
      startLiveAccessSync();
    } else if (isAuthEnforced()) {
      if (isPrivateSection(currentSection) || isAdminSection(currentSection)) {
        const currentDesk = router?.getCurrentDesk?.() || 'chat';
        setPendingRoute(currentDesk, currentSection);
        router?.routeTo?.(currentDesk, 'login', false);
      } else if (currentSection === 'home') {
        router?.routeTo?.('chat', 'home', false);
      }
    }

    return state;
  }

  async function handleLoginSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    setAuthAlert('');

    const identifier = String(el('auth-login-email')?.value || '').trim();
    const password = String(el('auth-login-password')?.value || '');
    const submitBtn = el('auth-login-submit');

    if (!identifier || !password) {
      setAuthAlert('Enter both your nickname (or email) and password.');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
    }

    try {
      const res = await requestJson('/api/auth', {
        method: 'POST',
        body: { action: 'login', identifier, email: identifier, password },
      });
      const data = res.data;
      if (!res.ok || !data.authenticated || !data.user) {
        setAuthAlert(data.error || 'Unable to sign in. Please check your credentials.');
        return;
      }

      state.configured = true;
      state.authenticated = true;
      state.needsAdminBootstrap = false;
      state.user = data.user;
      state.sessionResolved = true;
      saveAuthHint(state.user);
      if (el('auth-login-password')) el('auth-login-password').value = '';
      if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

      syncLockAndTopbarUI();
      syncAuthViewShell();
      globalThis.JPUsage?.refresh?.();
      ensureSessionStartedAt({ reset: true });

      const pending = consumePendingRoute();
      const target = pending && canAccessSection(pending.section)
        ? pending
        : { desk: 'chat', section: 'payoff' };
      globalThis.JPWorkspaceRouter?.routeTo?.(target.desk, target.section, true);
      startLiveAccessSync();

      const finishPostLoginHandoff = ({ greeted = false } = {}) => {
        showWelcomeBackToast(state.user, { force: true, silent: greeted });
        openDeskChooserModal();
        loadUpdates({ silent: true });
      };
      if (typeof globalThis.JPWorkspaceBoot?.runPostLoginShowcase === 'function') {
        globalThis.JPWorkspaceBoot.runPostLoginShowcase({ greeting: getWorkspaceGreeting(state.user), onComplete: finishPostLoginHandoff });
      } else {
        finishPostLoginHandoff();
      }
    } catch {
      setAuthAlert('Network error while signing in. Please try again.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In to Workspace';
      }
    }
  }

  async function handleRegisterSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    setAuthAlert('');

    const inviteCode = String(el('auth-reg-invite')?.value || '').trim().toUpperCase();
    const displayName = String(el('auth-reg-name')?.value || '').trim();
    const nickname = String(el('auth-reg-nickname')?.value || '').trim();
    const password = String(el('auth-reg-password')?.value || '');
    const confirm = String(el('auth-reg-confirm')?.value || '');
    const submitBtn = el('auth-register-submit');

    if (!state.needsAdminBootstrap && !inviteCode) {
      setAuthAlert('Enter the unique invitation code provided by the administrator.');
      el('auth-reg-invite')?.focus();
      return;
    }
    if (displayName.length < 2) {
      setAuthAlert('Enter your full name (at least 2 characters).');
      el('auth-reg-name')?.focus();
      return;
    }
    if (nickname.length < 2 || nickname.length > 32) {
      setAuthAlert('Enter a nickname (2 to 32 characters). This will be shown publicly.');
      el('auth-reg-nickname')?.focus();
      return;
    }
    if (password.length < 8) {
      setAuthAlert('Choose a password with at least 8 characters.');
      el('auth-reg-password')?.focus();
      return;
    }
    if (password !== confirm) {
      setAuthAlert('Password confirmation does not match.');
      el('auth-reg-confirm')?.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Validating Invite & Activating...';
    }

    try {
      const res = await requestJson('/api/auth', {
        method: 'POST',
        body: {
          action: 'register',
          inviteCode,
          displayName,
          nickname,
          password,
        },
      });
      const data = res.data;
      if (!res.ok || !data.user) {
        setAuthAlert(data.error || 'Could not complete registration.');
        return;
      }

      state.configured = true;
      state.authenticated = Boolean(data.authenticated);
      state.needsAdminBootstrap = false;
      state.user = data.user;
      state.sessionResolved = true;
      if (state.authenticated && state.user) saveAuthHint(state.user);
      if (el('auth-reg-password')) el('auth-reg-password').value = '';
      if (el('auth-reg-confirm')) el('auth-reg-confirm').value = '';
      if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

    syncLockAndTopbarUI();
      syncAuthViewShell();

      if (state.authenticated) {
        const pending = consumePendingRoute();
        const defaultTarget = data.bootstrappedAdmin
          ? { desk: 'chat', section: 'admin' }
          : { desk: 'chat', section: 'payoff' };
        const target = pending && canAccessSection(pending.section) ? pending : defaultTarget;
        globalThis.JPWorkspaceRouter?.routeTo?.(target.desk, target.section, true);
        const finishPostRegisterHandoff = ({ greeted = false } = {}) => {
          if (greeted) showWelcomeBackToast(state.user, { force: true, silent: true });
          if (!data.bootstrappedAdmin) {
            openDeskChooserModal();
          }
          loadUpdates({ silent: true });
        };
        if (typeof globalThis.JPWorkspaceBoot?.runPostLoginShowcase === 'function') {
          globalThis.JPWorkspaceBoot.runPostLoginShowcase({ greeting: getWorkspaceGreeting(state.user), onComplete: finishPostRegisterHandoff });
        } else {
          finishPostRegisterHandoff();
        }
      } else {
        setAuthTab('login', { preserveAlert: true });
        setAuthAlert('Account created. Sign in with your nickname and password.', 'success');
      }
    } catch {
      setAuthAlert('Network error while creating account. Please try again.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Redeem Invite & Enter Workspace';
      }
    }
  }

  async function logout() {
    stopLiveAccessSync();
    closeDeskTimeoutModal();
    closeAccountPopover();
    closeAvatarPickerModal({ restoreFocus: false });
    closeDeskChooserModal();
    closePhoneDeskTour({ dismissForever: false });
    closeUpdatePopup({ markSeen: false, force: true });
    updatePopupShownForId = null;
    globalThis.JPShiftScratchpad?.clearAll?.();
    globalThis.JPCurrencyConverter?.clear?.();
    globalThis.JPQACalculator?.clear?.();
    globalThis.JPWorkspaceWipeSession?.({ resetDrillLocal: true });
    removeSessionValue(DESK_CHOICE_SESSION_KEY);
    try {
      if (isAuthEnforced() && typeof globalThis.fetch === 'function') {
        await requestJson('/api/auth', {
          method: 'POST',
          body: { action: 'logout' },
        });
      }
    } catch {
      // Clear local state regardless
    }

    stopAdminLiveFloorPoll();
    stopProfileSessionTimer();
    hideWelcomeBackToast();
    clearSessionStartedAt();
    closeAdminUserStatsModal();
    state.authenticated = false;
    state.user = null;
    state.adminData = null;
    state.profileStats = null;
    state.updates = [];
    state.updatesLoaded = false;
    state.activeAnnouncement = null;
    renderLiveAnnouncementBanner(null);
    clearAuthHint();
    clearPendingRoute();
    syncUpdatesUnreadDot();
    if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

    syncLockAndTopbarUI();
    syncAuthViewShell();
    globalThis.JPGrammarStudio?.syncAuthLock?.();
    globalThis.JPUsage?.refresh?.();
    globalThis.JPUsage?.refresh?.();

    const router = globalThis.JPWorkspaceRouter;
    const currentSection = router?.getCurrentSection?.() || '';
    if (isPrivateSection(currentSection) || isAdminSection(currentSection)) {
      router?.routeTo?.('chat', 'home', true);
    }
  }

  function trackEvent({ eventType, desk, toolKey, noteId = null, eventId = null }) {
    if (!isAuthEnforced() || !isAuthenticated() || typeof globalThis.fetch !== 'function') return;
    const resolvedDesk = desk || TOOL_META[toolKey]?.desk || 'chat';
    requestJson('/api/auth', {
      method: 'POST',
      body: {
        action: 'track-event',
        eventType,
        desk: resolvedDesk,
        toolKey,
        noteId,
        eventId,
      },
    }).catch(() => {});
  }

  // --- SITE UPDATES & ADMIN CONTROL CENTER ---
  function getUserScopedUpdatesSeenKey() {
    const uid = String(state.user?.id || '').trim();
    return uid ? `${UPDATES_SEEN_STORAGE_KEY}:${uid}` : '';
  }

  function getSeenUpdateId() {
    try {
      const uid = String(state.user?.id || '').trim();
      const scopedKey = getUserScopedUpdatesSeenKey();
      if (scopedKey) {
        const scopedRaw = globalThis.localStorage?.getItem(scopedKey);
        if (scopedRaw !== null && scopedRaw !== undefined && scopedRaw !== '') {
          const scopedVal = Number(scopedRaw || 0);
          return Number.isFinite(scopedVal) && scopedVal > 0 ? scopedVal : 0;
        }
        const owner = String(globalThis.localStorage?.getItem(UPDATES_SEEN_OWNER_STORAGE_KEY) || '').trim();
        if (owner && owner !== uid) {
          return 0;
        }
      }
      const n = Number(globalThis.localStorage?.getItem(UPDATES_SEEN_STORAGE_KEY) || 0);
      return Number.isFinite(n) && n > 0 ? n : 0;
    } catch {
      return 0;
    }
  }

  function getUnreadUpdatesCount() {
    if (!isAuthenticated() || !Array.isArray(state.updates) || state.updates.length === 0) return 0;
    const seenId = getSeenUpdateId();
    return state.updates.filter(u => Number(u?.id || 0) > seenId).length;
  }

  function syncUpdatesUnreadDot() {
    const dot = el('desk-updates-dot');
    if (!dot) return;
    const unreadCount = getUnreadUpdatesCount();
    if (unreadCount <= 0) {
      dot.hidden = true;
      dot.textContent = '';
      return;
    }
    dot.hidden = false;
    dot.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    dot.setAttribute?.('aria-label', `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`);
  }

  function markUpdatesSeen() {
    if (!Array.isArray(state.updates) || state.updates.length === 0) return;
    const maxId = state.updates.reduce((max, u) => Math.max(max, Number(u?.id || 0)), 0);
    if (maxId > 0) {
      try {
        globalThis.localStorage?.setItem(UPDATES_SEEN_STORAGE_KEY, String(maxId));
        const uid = String(state.user?.id || '').trim();
        const scopedKey = getUserScopedUpdatesSeenKey();
        if (scopedKey && uid) {
          globalThis.localStorage?.setItem(scopedKey, String(maxId));
          globalThis.localStorage?.setItem(UPDATES_SEEN_OWNER_STORAGE_KEY, uid);
        }
      } catch {
        // Ignore storage errors
      }
    }
    syncUpdatesUnreadDot();
  }

  function formatUpdateSummaryHtml(summary) {
    const lines = String(summary || '').replace(/\r\n/g, '\n').split('\n');
    const blocks = [];
    let listItems = [];

    const flushList = () => {
      if (!listItems.length) return;
      blocks.push(`<ul class="update-summary-list">${listItems.join('')}</ul>`);
      listItems = [];
    };

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        flushList();
        continue;
      }
      const bulletMatch = trimmed.match(/^(?:-|\*|•)\s+(.+)$/);
      if (bulletMatch) {
        listItems.push(`<li>${escapeHtml(bulletMatch[1])}</li>`);
      } else {
        flushList();
        blocks.push(`<p class="update-summary-lead">${escapeHtml(trimmed)}</p>`);
      }
    }
    flushList();
    return blocks.join('');
  }

  let updatePopupShownForId = null;
  let updatePopupTimerId = null;
  let updatePopupRemaining = 0;
  let updatePopupTotalSeconds = UPDATE_POPUP_COUNTDOWN_SECONDS;

  function isUpdatePopupOpen() {
    const modal = el('update-popup-modal');
    return Boolean(modal && !modal.hidden);
  }

  function clearUpdatePopupTimer() {
    if (updatePopupTimerId) {
      clearInterval(updatePopupTimerId);
      updatePopupTimerId = null;
    }
  }

  function syncUpdatePopupButtons() {
    const modal = el('update-popup-modal');
    const closeBtn = el('update-popup-close-btn');
    const viewAllBtn = el('update-popup-view-all-btn');
    const timerPill = el('update-popup-timer-pill');
    const progressBar = el('update-popup-progress-bar');
    const locked = updatePopupRemaining > 0;
    if (modal?.dataset) {
      modal.dataset.locked = locked ? 'true' : 'false';
    }
    if (closeBtn) {
      closeBtn.disabled = locked;
      closeBtn.textContent = locked ? `Skip (${updatePopupRemaining}s)` : 'Got it';
    }
    if (viewAllBtn) {
      viewAllBtn.disabled = locked;
    }
    if (timerPill) {
      timerPill.textContent = locked ? `Please read (${updatePopupRemaining}s)` : 'Ready';
      timerPill.classList?.toggle?.('is-ready', !locked);
    }
    if (progressBar?.style) {
      const total = Math.max(1, Number(updatePopupTotalSeconds) || UPDATE_POPUP_COUNTDOWN_SECONDS);
      const pct = locked
        ? Math.max(0, Math.min(100, Math.round(((total - updatePopupRemaining) / total) * 100)))
        : 100;
      progressBar.style.width = `${pct}%`;
    }
  }

  function openUpdatePopup(update, { countdownSeconds = 5 } = {}) {
    const modal = el('update-popup-modal');
    if (!modal || !update) return;
    clearUpdatePopupTimer();
    updatePopupShownForId = Number(update.id || 0) || updatePopupShownForId;

    const catMap = {
      feature: 'Feature',
      improvement: 'Improvement',
      fix: 'Fix',
      announcement: 'Announcement',
    };
    const cat = String(update.category || 'feature').toLowerCase();
    const summaryText = String(update.summary || '');
    if (el('update-popup-title')) el('update-popup-title').textContent = String(update.title || 'Workspace Update');
    const summaryEl = el('update-popup-summary');
    if (summaryEl) {
      summaryEl.textContent = summaryText;
      summaryEl.innerHTML = formatUpdateSummaryHtml(summaryText);
    }
    if (el('update-popup-category')) el('update-popup-category').textContent = catMap[cat] || 'Update';
    const verEl = el('update-popup-version');
    if (verEl) {
      const ver = String(update.versionTag || '').trim();
      verEl.textContent = ver;
      verEl.hidden = !ver;
    }

    updatePopupTotalSeconds = Math.max(1, Number(countdownSeconds) || UPDATE_POPUP_COUNTDOWN_SECONDS);
    updatePopupRemaining = Math.max(0, Number(countdownSeconds) || 0);
    syncUpdatePopupButtons();
    modal.hidden = false;

    if (updatePopupRemaining > 0 && typeof setInterval === 'function') {
      updatePopupTimerId = setInterval(() => {
        updatePopupRemaining = Math.max(0, updatePopupRemaining - 1);
        syncUpdatePopupButtons();
        if (updatePopupRemaining <= 0) {
          clearUpdatePopupTimer();
          el('update-popup-close-btn')?.focus?.();
        }
      }, 1000);
    }
  }

  function closeUpdatePopup({ markSeen = true, force = false } = {}) {
    if (!force && updatePopupRemaining > 0) return false;
    clearUpdatePopupTimer();
    updatePopupRemaining = 0;
    const modal = el('update-popup-modal');
    if (modal) {
      modal.hidden = true;
      if (modal.dataset) modal.dataset.locked = 'false';
    }
    if (markSeen) markUpdatesSeen();
    if (!force && state.deskChooserOpen) {
      el('desk-choice-phone-btn')?.focus?.();
    }
    return true;
  }

  function maybeShowUnreadUpdatePopup() {
    if (!isAuthenticated() || state.phoneTourOpen) return;
    const activeSection = globalThis.JPWorkspaceRouter?.getCurrentSection?.() || '';
    if (activeSection === 'updates' || activeSection === 'login') return;
    if (getUnreadUpdatesCount() <= 0) return;
    const seenId = getSeenUpdateId();
    const unread = (state.updates || []).filter(u => Number(u?.id || 0) > seenId);
    if (!unread.length) return;
    unread.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    const latest = unread[0];
    if (!latest || Number(latest.id || 0) === updatePopupShownForId) return;
    openUpdatePopup(latest, { countdownSeconds: UPDATE_POPUP_COUNTDOWN_SECONDS });
  }

  function setUpdateAdminAlert(msg = '', tone = 'error') {
    const alertEl = el('admin-update-alert');
    if (!alertEl) return;
    if (!msg) {
      alertEl.hidden = true;
      alertEl.textContent = '';
      if (alertEl.dataset) delete alertEl.dataset.tone;
      return;
    }
    if (alertEl.dataset) alertEl.dataset.tone = tone;
    alertEl.hidden = false;
    alertEl.textContent = msg;
  }

  function renderUpdatesFeed() {
    const container = el('updates-feed-list');
    if (!container) return;
    const all = Array.isArray(state.updates) ? state.updates : [];
    const filtered = state.updateFilter === 'all'
      ? all
      : all.filter(u => u.category === state.updateFilter);

    if (state.updatesLoading && !all.length) {
      container.innerHTML = '<div class="admin-empty-state">Loading workspace updates...</div>';
      return;
    }

    if (!filtered.length) {
      const msg = state.updateFilter === 'all'
        ? 'No workspace updates have been published yet. New releases will appear here.'
        : 'No updates match this category filter yet.';
      container.innerHTML = `<div class="admin-empty-state">${escapeHtml(msg)}</div>`;
      return;
    }

    container.innerHTML = filtered.map(u => {
      const cat = UPDATE_CATEGORY_LABELS[u.category] ? u.category : 'feature';
      const catLabel = UPDATE_CATEGORY_LABELS[cat] || 'Feature';
      const authorName = u.authorName || 'Workspace Admin';
      const authorAvatar = renderAvatarMarkup(u.authorAvatarKey, getInitials(authorName, ''), 'updates-author-avatar');
      const canManage = isAdmin();

      if (canManage && Number(state.editingUpdateId) === Number(u.id)) {
        return `
          <article class="updates-entry updates-entry-editing">
            <form class="updates-inline-edit-form" data-edit-update-id="${escapeHtml(u.id)}" novalidate>
              <div class="updates-inline-edit-grid">
                <label class="updates-inline-field">
                  <span>Headline</span>
                  <input type="text" name="title" maxlength="140" value="${escapeHtml(u.title)}" required>
                </label>
                <label class="updates-inline-field">
                  <span>Version Tag</span>
                  <input type="text" name="versionTag" maxlength="24" value="${escapeHtml(u.versionTag || '')}" placeholder="e.g. v2.7">
                </label>
                <label class="updates-inline-field">
                  <span>Category</span>
                  <select name="category" class="config-select">
                    <option value="feature" ${cat === 'feature' ? 'selected' : ''}>Feature</option>
                    <option value="improvement" ${cat === 'improvement' ? 'selected' : ''}>Improvement</option>
                    <option value="fix" ${cat === 'fix' ? 'selected' : ''}>Fix</option>
                    <option value="announcement" ${cat === 'announcement' ? 'selected' : ''}>Announcement</option>
                  </select>
                </label>
              </div>
              <label class="updates-inline-field">
                <span>Summary</span>
                <textarea name="summary" rows="4" maxlength="2000" required>${escapeHtml(u.summary)}</textarea>
              </label>
              <div class="updates-inline-edit-foot">
                <label class="updates-inline-pin">
                  <input type="checkbox" name="isPinned" ${u.isPinned ? 'checked' : ''}>
                  <span>Pin to top</span>
                </label>
                <div class="updates-inline-edit-actions">
                  <span class="updates-inline-error" role="alert" hidden></span>
                  <button class="btn btn-sm btn-ghost" type="button" data-update-action="cancel-edit">Cancel</button>
                  <button class="btn btn-sm btn-primary" type="submit">Save Changes</button>
                </div>
              </div>
            </form>
          </article>`;
      }

      return `
        <article class="updates-entry">
          <div class="updates-entry-meta">
            <div class="updates-badges">
              ${u.isPinned ? '<span class="updates-pin-badge">Pinned</span>' : ''}
              <span class="updates-cat-badge" data-category="${escapeHtml(cat)}">${escapeHtml(catLabel)}</span>
              ${u.versionTag ? `<span class="updates-version-badge">${escapeHtml(u.versionTag)}</span>` : ''}
            </div>
            <div class="updates-entry-right">
              <span class="updates-date">${escapeHtml(formatRelativeOrDate(u.createdAt))}</span>
              ${canManage ? `
                <div class="updates-entry-actions">
                  <button class="btn btn-sm btn-ghost" type="button" data-update-action="edit-update" data-update-id="${escapeHtml(u.id)}">Edit</button>
                  <button class="btn btn-sm btn-ghost" type="button" data-update-action="delete-update" data-update-id="${escapeHtml(u.id)}">Delete</button>
                </div>
              ` : ''}
            </div>
          </div>
          <h2 class="updates-entry-title">${escapeHtml(u.title)}</h2>
          <div class="updates-entry-body">${formatUpdateSummaryHtml(u.summary)}</div>
          <div class="updates-entry-author">
            ${authorAvatar}
            <span>Published by ${escapeHtml(authorName)}</span>
          </div>
        </article>`;
    }).join('');
  }

  async function loadUpdates({ silent = false } = {}) {
    if (!isAuthenticated() || typeof globalThis.fetch !== 'function') return [];
    state.updatesLoading = true;
    if (!silent && !state.updatesLoaded) renderUpdatesFeed();

    try {
      const res = await requestJson('/api/updates', {
        method: 'GET',
        cache: 'no-store',
      });
      const data = res.data;
      if (!res.ok || !Array.isArray(data.updates)) {
        return state.updates;
      }
      state.updates = data.updates;
      state.updatesLoaded = true;
      syncUpdatesUnreadDot();
      renderLiveAnnouncementBanner(findPinnedAnnouncement(state.updates));
      const activeSection = globalThis.JPWorkspaceRouter?.getCurrentSection?.() || '';
      if (!silent || activeSection === 'updates') {
        renderUpdatesFeed();
      }
      maybeShowUnreadUpdatePopup();
      return state.updates;
    } catch {
      return state.updates;
    } finally {
      state.updatesLoading = false;
      const activeSection = globalThis.JPWorkspaceRouter?.getCurrentSection?.() || '';
      if (!silent || activeSection === 'updates') renderUpdatesFeed();
    }
  }

  function renderStarString(rating) {
    const filled = Math.max(0, Math.min(5, Math.round(Number(rating || 0))));
    return `${'&#9733;'.repeat(filled)}<span class="testimonial-stars-muted">${'&#9733;'.repeat(5 - filled)}</span>`;
  }

  function setTestimonialRating(stars) {
    const val = Math.max(0, Math.min(5, Number(stars || 0)));
    state.testimonialDraftRating = val;
    const labels = ['', '1 / 5 - Needs work', '2 / 5 - Fair', '3 / 5 - Good', '4 / 5 - Great', '5 / 5 - Essential'];
    if (el('testimonial-rating-label')) {
      el('testimonial-rating-label').textContent = labels[val] || 'Select rating';
    }
    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('#testimonial-star-picker .testimonial-star-btn').forEach(btn => {
        const bVal = Number(btn.dataset.star || 0);
        const active = bVal <= val;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', bVal === val ? 'true' : 'false');
      });
    }
  }

  function updateTestimonialNamePreview() {
    const previewEl = el('testimonial-name-preview');
    if (!previewEl) return;
    const mode = String(el('testimonial-name-mode')?.value || state.user?.reviewNameMode || 'nickname');
    const nickVal = String(el('testimonial-nickname-input')?.value ?? state.user?.nickname ?? '').trim();
    const fullVal = String(el('testimonial-fullname-input')?.value ?? state.user?.displayName ?? '').trim();
    const shown = mode === 'full_name'
      ? (fullVal || nickVal || 'Workspace Member')
      : (nickVal || fullVal || 'Workspace Member');
    previewEl.textContent = `Posting as: ${shown}`;
  }

  function syncTestimonialIdentityInputs({ force = false } = {}) {
    if (!state.user) return;
    const modeEl = el('testimonial-name-mode');
    const nickEl = el('testimonial-nickname-input');
    const fullEl = el('testimonial-fullname-input');
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    const preferredMode = state.myTestimonial?.reviewNameMode || state.user.reviewNameMode || 'nickname';
    if (modeEl && (force || active !== modeEl)) {
      modeEl.value = preferredMode === 'full_name' ? 'full_name' : 'nickname';
    }
    if (nickEl && (force || active !== nickEl) && (force || !nickEl.dataset?.userDirty)) {
      nickEl.value = String(state.user.nickname || '');
    }
    if (fullEl && (force || active !== fullEl) && (force || !fullEl.dataset?.userDirty)) {
      fullEl.value = String(state.user.displayName || '');
    }
    updateTestimonialNamePreview();
  }

  function testimonialLanguageName(code) {
    if (!code || code === 'und') return '';
    try {
      return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) || '';
    } catch {
      return '';
    }
  }

  function renderTestimonialText(item) {
    const language = testimonialLanguageName(item.sourceLanguage);
    const setupMissing = item.translationUnavailableReason === 'setup_required';
    const providerMissing = item.translationUnavailableReason === 'provider_unconfigured';
    const retryWaiting = Date.parse(item.translationRetryAt) > Date.now();
    const unavailableMessage = setupMissing || providerMissing
      ? (isAdmin() ? (setupMissing ? 'English translation needs database setup.' : 'English translation provider is not configured.') : 'English translation is not available yet.')
      : `${language ? `Original in ${language}. ` : ''}English translation is temporarily unavailable.${retryWaiting ? ` Next retry after ${new Date(item.translationRetryAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.` : ''}`;
    const retryButton = !setupMissing && !providerMissing && ['failed', 'unavailable'].includes(item.translationStatus)
      ? `<button type="button" data-testimonial-action="retry-translation">${retryWaiting ? 'Check translation status' : 'Retry English translation'}</button>` : '';
    return `
      <p class="testimonial-quote"${item.feedbackEnglish ? ' lang="en"' : item.sourceLanguage ? ` lang="${escapeHtml(item.sourceLanguage)}"` : ''}>${escapeHtml(item.feedbackEnglish || item.feedback)}</p>
      ${item.feedbackEnglish ? `<div class="testimonial-language">
        <span>Translated from ${escapeHtml(language || 'the original')}</span>
        <button type="button" data-testimonial-action="toggle-original" aria-pressed="false">Show original</button>
      </div>` : item.translationStatus === 'pending' ? '<p class="testimonial-language">Preparing English translation…</p>'
        : ['failed', 'unavailable'].includes(item.translationStatus) ? `<div class="testimonial-language"><span>${escapeHtml(unavailableMessage)}</span>${retryButton}</div>` : ''}
    `;
  }

  function renderTestimonials() {
    const avgEl = el('testimonials-avg-rating');
    const totalEl = el('testimonials-total-count');
    const topEl = el('testimonials-top-feature');
    const stats = state.testimonialsStats || { total: 0, averageRating: 0, topFeature: '' };

    if (avgEl) avgEl.textContent = stats.total ? `${stats.averageRating.toFixed(1)} / 5` : '-';
    if (totalEl) totalEl.textContent = String(stats.total || 0);
    if (topEl) topEl.textContent = stats.topFeature || '-';

    const authed = isAuthenticated();
    const guestCta = el('testimonials-guest-cta');
    const doneBanner = el('testimonials-already-submitted');
    const form = el('testimonials-form');

    if (guestCta) guestCta.hidden = authed;
    const isEditingOwn = Boolean(authed && state.testimonialsHasSubmitted && state.testimonialEditing);
    if (doneBanner) doneBanner.hidden = !authed || !state.testimonialsHasSubmitted || isEditingOwn;
    if (form) form.hidden = !authed || (state.testimonialsHasSubmitted && !isEditingOwn);
    if (el('testimonials-form-title')) {
      el('testimonials-form-title').textContent = isEditingOwn ? 'Edit Your Workspace Review' : 'Share Your Workspace Feedback';
    }
    if (el('testimonial-cancel-edit-btn')) {
      el('testimonial-cancel-edit-btn').hidden = !isEditingOwn;
    }
    if (el('testimonial-submit-btn') && !el('testimonial-submit-btn').disabled) {
      el('testimonial-submit-btn').textContent = isEditingOwn ? 'Save Review Changes' : 'Submit One-Time Review';
    }

    if (authed && state.testimonialsHasSubmitted && state.myTestimonial && el('testimonials-own-summary')) {
      el('testimonials-own-summary').textContent =
        `You rated ${state.myTestimonial.rating}/5 and highlighted "${state.myTestimonial.bestFeature}".`;
    }

    if (authed && (!state.testimonialsHasSubmitted || isEditingOwn)) {
      syncTestimonialIdentityInputs();
    }

    const listEl = el('testimonials-list');
    if (!listEl) return;

    const all = Array.isArray(state.testimonials) ? state.testimonials : [];
    if (state.testimonialsLoading && !all.length) {
      listEl.innerHTML = '<div class="admin-empty-state">Loading team testimonials...</div>';
      return;
    }

    const filter = state.testimonialsFeatureFilter || 'all';
    const filtered = filter === 'all' ? all : all.filter(t => t.bestFeature === filter);

    if (!filtered.length) {
      const msg = all.length === 0
        ? 'No testimonials yet. Be the first registered agent to share your review!'
        : 'No testimonials match this feature filter yet.';
      listEl.innerHTML = `<div class="admin-empty-state">${escapeHtml(msg)}</div>`;
      return;
    }

    // Hanging lanyard badges: cord + clip stay still, .badge-hanger carries the
    // resting tilt and pendulum sway, .badge-flipper performs the Y-axis flip.
    // The back face holds the readable content; the front face is a visual
    // summary (aria-hidden) so screen readers do not hear the name twice.
    listEl.innerHTML = filtered.map((item, idx) => {
      const authorName = String(item.authorName || 'Workspace Member').trim() || 'Workspace Member';
      const initials = getInitials(authorName, '');
      const displayName = `${escapeHtml(authorName)}${item.isOwn ? ' (You)' : ''}`;
      const ratingLabel = `${escapeHtml(String(item.rating))} out of 5 stars`;
      const feature = escapeHtml(item.bestFeature);
      const portrait = renderAvatarMarkup(item.authorAvatarKey, initials, 'badge-portrait-avatar');
      const miniAvatar = renderAvatarMarkup(item.authorAvatarKey, initials, 'updates-author-avatar badge-mini-avatar');
      const agentBadge = renderAgentTypeBadge(item.authorAgentType);
      const canViewProfile = Boolean(authed && item.authorId);
      return `
        <article class="testimonial-card testimonial-badge${item.isOwn ? ' testimonial-card-own' : ''}" data-testimonial-id="${escapeHtml(String(item.id))}" style="--badge-i:${idx}">
          <svg class="badge-wire" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 8.5 C 22 8.5, 34 1.5, 50 1.5 C 66 1.5, 78 8.5, 100 8.5"/></svg>
          <span class="badge-clip" aria-hidden="true"></span>
          <span class="badge-cord" aria-hidden="true"></span>
          <div class="badge-hanger">
            <button class="badge-flip-toggle" type="button" aria-pressed="false" aria-label="Flip review card from ${escapeHtml(authorName)}"></button>
            <div class="badge-flipper">
              <div class="badge-face badge-front" aria-hidden="true">
                <span class="badge-hole"></span>
                <div class="badge-front-head">
                  <span class="badge-eyebrow">${agentBadge || 'Agent review'}</span>
                  <span class="testimonial-feature-badge">${feature}</span>
                </div>
                <div class="badge-portrait">${portrait}</div>
                <div class="badge-front-id">
                  <span class="testimonial-author-name">${displayName}</span>
                  <span class="testimonial-stars-display">${renderStarString(item.rating)}</span>
                </div>
                <div class="badge-front-foot">
                  <span>View review</span>
                  <span class="badge-dot"></span>
                </div>
              </div>
              <div class="badge-face badge-back">
                <span class="badge-hole" aria-hidden="true"></span>
                <div class="badge-back-head">
                  ${miniAvatar}
                  <div class="badge-back-id">
                    <span class="testimonial-author-name">${displayName}</span>
                    <span class="testimonial-stars-display" role="img" aria-label="${ratingLabel}">${renderStarString(item.rating)}</span>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="testimonial-feature-badge badge-back-tag">${feature}</span>
                  ${agentBadge}
                </div>
                <div class="testimonial-text" aria-live="polite">${renderTestimonialText(item)}</div>
                <div class="badge-back-foot">
                  <span class="testimonial-date">${escapeHtml(formatRelativeOrDate(item.createdAt))}</span>
                  <div style="display:flex;align-items:center;gap:6px;">
                    ${canViewProfile ? `<button class="btn btn-sm btn-ghost testimonial-view-profile-btn" type="button" data-testimonial-action="view-profile" data-user-id="${escapeHtml(item.authorId)}">Profile</button>` : ''}
                    ${item.isOwn ? '<button class="btn btn-sm badge-edit-btn" type="button" data-testimonial-action="edit-own">Edit</button>' : ''}
                  </div>
                  <span class="badge-stamp" aria-hidden="true">
                    <svg viewBox="0 0 32 32" focusable="false"><path d="M16 2.5l3.3 2.4 4-.3 1.3 3.8 3.4 2.2-1 3.9 1.6 3.7-2.9 2.8-.4 4-3.9 1-2.4 3.3-3.7-1.6-3.7 1.6-2.4-3.3-3.9-1-.4-4L2.9 18.2l1.6-3.7-1-3.9 3.4-2.2 1.3-3.8 4 .3z"/><path class="badge-stamp-check" d="M11 16.4l3.4 3.3 6.6-7"/></svg>
                    <span>Verified agent</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function setTestimonialFlip(card, flipped) {
    if (!card) return;
    const was = card.classList.contains('is-flipped');
    card.classList.toggle('is-flipped', flipped);
    card.querySelector?.('.badge-flip-toggle')?.setAttribute('aria-pressed', flipped ? 'true' : 'false');
    if (was && !flipped) startTestimonialSway(card);
  }

  function startTestimonialSway(card) {
    if (!card || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    card.classList.remove('is-swaying');
    void card.offsetWidth; // restart the keyframes
    card.classList.add('is-swaying');
  }

  function bindTestimonialBadgeEvents(listEl) {
    if (!listEl) return;

    listEl.addEventListener('click', e => {
      const retryBtn = e.target?.closest?.('[data-testimonial-action="retry-translation"]');
      if (retryBtn) {
        const card = retryBtn.closest('.testimonial-card');
        const item = state.testimonials.find(review => String(review.id) === card?.dataset.testimonialId);
        if (!item || item.translationStatus === 'pending') return;
        item.translationStatus = 'pending';
        const content = card?.querySelector('.testimonial-text');
        if (content) content.innerHTML = renderTestimonialText(item);
        void refreshTestimonialTranslations(testimonialLoadVersion);
        return;
      }
      const originalBtn = e.target?.closest?.('[data-testimonial-action="toggle-original"]');
      if (originalBtn) {
        const card = originalBtn.closest('.testimonial-card');
        const item = state.testimonials.find(review => String(review.id) === card?.dataset.testimonialId);
        const quote = card?.querySelector('.testimonial-quote');
        if (!item?.feedbackEnglish || !quote) return;
        const showOriginal = originalBtn.getAttribute('aria-pressed') !== 'true';
        quote.textContent = showOriginal ? item.feedback : item.feedbackEnglish;
        quote.lang = showOriginal ? item.sourceLanguage || 'und' : 'en';
        quote.scrollTop = 0;
        originalBtn.setAttribute('aria-pressed', String(showOriginal));
        originalBtn.textContent = showOriginal ? 'Show English' : 'Show original';
        return;
      }
      const editBtn = e.target?.closest?.('[data-testimonial-action="edit-own"]');
      if (editBtn) {
        e.stopPropagation?.();
        startEditingTestimonial();
        el('testimonials-form')?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        return;
      }
      const viewProfileBtn = e.target?.closest?.('[data-testimonial-action="view-profile"]');
      if (viewProfileBtn) {
        e.stopPropagation?.();
        const targetId = viewProfileBtn.dataset?.userId || viewProfileBtn.getAttribute?.('data-user-id') || '';
        if (targetId) openTeammateProfile(targetId);
        return;
      }
      const card = e.target?.closest?.('.testimonial-card');
      if (card) setTestimonialFlip(card, !card.classList.contains('is-flipped'));
    });

    // Tabbing onto back-face action buttons turns the card so they are visible
    listEl.addEventListener('focusin', e => {
      if (e.target?.matches?.('[data-testimonial-action]')) {
        setTestimonialFlip(e.target.closest?.('.testimonial-card'), true);
      }
    });

    listEl.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const card = e.target?.closest?.('.testimonial-card.is-flipped');
      if (!card) return;
      setTestimonialFlip(card, false);
      card.querySelector?.('.badge-flip-toggle')?.focus?.();
    });

    // Cursor-reactive holographic sheen (rAF throttled)
    let frame = 0;
    let pending = null;
    listEl.addEventListener('pointermove', e => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const card = e.target?.closest?.('.testimonial-card');
      if (!card) return;
      pending = { card, x: e.clientX, y: e.clientY };
      if (frame) return;
      frame = (globalThis.requestAnimationFrame || (fn => setTimeout(fn, 16)))(() => {
        frame = 0;
        if (!pending) return;
        const rect = pending.card.getBoundingClientRect();
        if (rect.width && rect.height) {
          const mx = Math.max(0, Math.min(100, ((pending.x - rect.left) / rect.width) * 100));
          const my = Math.max(0, Math.min(100, ((pending.y - rect.top) / rect.height) * 100));
          pending.card.style.setProperty('--mx', `${mx.toFixed(1)}%`);
          pending.card.style.setProperty('--my', `${my.toFixed(1)}%`);
        }
        pending = null;
      });
    });

    // Damped pendulum settle when the pointer leaves a hover-flipped badge
    listEl.addEventListener('pointerout', e => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const card = e.target?.closest?.('.testimonial-card');
      if (!card || card.contains(e.relatedTarget) || card.classList.contains('is-flipped')) return;
      startTestimonialSway(card);
    });

    listEl.addEventListener('animationend', e => {
      if (e.animationName === 'badge-sway') e.target?.closest?.('.testimonial-card')?.classList.remove('is-swaying');
    });
  }

  let testimonialLoadVersion = 0;
  let testimonialTranslationRefreshVersion = null;

  async function refreshTestimonialTranslations(version) {
    if (testimonialTranslationRefreshVersion === version) return;
    testimonialTranslationRefreshVersion = version;
    try {
      for (let attempt = 0; attempt <= 6; attempt++) {
        await new Promise(resolve => setTimeout(resolve, attempt === 0 ? 400 : 1500));
        if (version !== testimonialLoadVersion || el('testimonialsview')?.hidden !== false) return;
        if (!state.testimonials.some(item => item.translationStatus === 'pending')) return;
        const updates = new Map();
        if (attempt < 6) {
          try {
            const res = await requestJson('/api/testimonials?view=translations', { method: 'GET' });
            if (res.ok && Array.isArray(res.data?.translations)) {
              for (const update of res.data.translations) updates.set(String(update.id), update);
            }
          } catch {
            // Leave the original visible and try again within the polling limit.
          }
        }
        if (version !== testimonialLoadVersion || el('testimonialsview')?.hidden !== false) return;
        const cards = el('testimonials-list')?.querySelectorAll('.testimonial-card') || [];
        for (const item of state.testimonials) {
          if (item.translationStatus !== 'pending') continue;
          const update = updates.get(String(item.id));
          if (update && update.feedbackVersion === item.feedbackVersion && update.translationStatus !== 'pending') {
            Object.assign(item, update);
          } else if (attempt === 6) {
            item.translationStatus = 'unavailable';
          } else {
            continue;
          }
          const card = Array.from(cards).find(node => node.dataset.testimonialId === String(item.id));
          const content = card?.querySelector('.testimonial-text');
          if (content) content.innerHTML = renderTestimonialText(item);
        }
      }
    } finally {
      if (testimonialTranslationRefreshVersion === version) testimonialTranslationRefreshVersion = null;
    }
  }

  async function loadTestimonials({ silent = false } = {}) {
    if (typeof globalThis.fetch !== 'function') return state.testimonials;
    const version = ++testimonialLoadVersion;
    state.testimonialsLoading = true;
    if (!silent && !state.testimonialsLoaded) renderTestimonials();
    try {
      const res = await requestJson('/api/testimonials', {
        method: 'GET',
      });
      const data = res.data;
      if (version !== testimonialLoadVersion || !res.ok || !Array.isArray(data?.testimonials)) {
        return state.testimonials;
      }
      state.testimonials = data.testimonials;
      state.testimonialsStats = data.stats || { total: 0, averageRating: 0, topFeature: '' };
      state.testimonialsHasSubmitted = Boolean(data.hasSubmitted);
      state.myTestimonial = data.myTestimonial || null;
      state.testimonialsLoaded = true;
      if (state.testimonials.some(item => item.translationStatus === 'pending')) {
        void refreshTestimonialTranslations(version);
      }
      return state.testimonials;
    } catch {
      return state.testimonials;
    } finally {
      if (version === testimonialLoadVersion) {
        state.testimonialsLoading = false;
        renderTestimonials();
      }
    }
  }

  function startEditingTestimonial() {
    const mine = state.myTestimonial;
    if (!mine || !isAuthenticated()) return;
    state.testimonialEditing = true;
    setTestimonialRating(Number(mine.rating || 5));
    if (el('testimonial-feature-select')) el('testimonial-feature-select').value = mine.bestFeature || '';
    if (el('testimonial-feedback-input')) {
      el('testimonial-feedback-input').value = mine.feedback || '';
      if (el('testimonial-char-count')) {
        el('testimonial-char-count').textContent = `(${String(mine.feedback || '').length} / 800)`;
      }
    }
    if (el('testimonial-form-error')) {
      el('testimonial-form-error').textContent = '';
      el('testimonial-form-error').hidden = true;
    }
    if (el('testimonial-nickname-input')?.dataset) delete el('testimonial-nickname-input').dataset.userDirty;
    if (el('testimonial-fullname-input')?.dataset) delete el('testimonial-fullname-input').dataset.userDirty;
    syncTestimonialIdentityInputs({ force: true });
    renderTestimonials();
    el('testimonial-feedback-input')?.focus?.();
  }

  function cancelEditingTestimonial() {
    state.testimonialEditing = false;
    if (el('testimonial-form-error')) {
      el('testimonial-form-error').textContent = '';
      el('testimonial-form-error').hidden = true;
    }
    renderTestimonials();
  }

  async function handleTestimonialSubmit(e) {
    if (e?.preventDefault) e.preventDefault();
    const errEl = el('testimonial-form-error');
    const submitBtn = el('testimonial-submit-btn');
    const isEditing = Boolean(state.testimonialEditing && state.testimonialsHasSubmitted);
    const showErr = msg => {
      if (!errEl) return;
      errEl.textContent = msg || '';
      errEl.hidden = !msg;
    };

    const rating = Number(state.testimonialDraftRating || 0);
    const bestFeature = String(el('testimonial-feature-select')?.value || '').trim();
    const feedback = String(el('testimonial-feedback-input')?.value || '').trim();
    const modeEl = el('testimonial-name-mode');
    const nickEl = el('testimonial-nickname-input');
    const fullEl = el('testimonial-fullname-input');
    const reviewNameMode = modeEl ? (String(modeEl.value || 'nickname') === 'full_name' ? 'full_name' : 'nickname') : null;
    const rawNickname = nickEl ? String(nickEl.value || '').trim() : null;
    const rawFullName = fullEl ? String(fullEl.value || '').trim() : null;

    if (rating < 1 || rating > 5) {
      showErr('Please select a star rating from 1 to 5.');
      return;
    }
    if (!bestFeature) {
      showErr('Please select the feature that helped you most.');
      el('testimonial-feature-select')?.focus?.();
      return;
    }
    if (rawFullName !== null && rawFullName !== '' && (rawFullName.length < 2 || rawFullName.length > 80)) {
      showErr('Full name must be between 2 and 80 characters.');
      fullEl?.focus?.();
      return;
    }
    if (rawNickname !== null && rawNickname !== '' && (rawNickname.length < 2 || rawNickname.length > 32)) {
      showErr('Nickname must be between 2 and 32 characters (or leave blank).');
      nickEl?.focus?.();
      return;
    }
    if (feedback.length < 10) {
      showErr('Please write at least 10 characters of feedback.');
      el('testimonial-feedback-input')?.focus?.();
      return;
    }

    const payload = { rating, bestFeature, feedback };
    if (reviewNameMode) payload.reviewNameMode = reviewNameMode;
    if (rawNickname !== null && (rawNickname !== String(state.user?.nickname || '') || nickEl?.dataset?.userDirty)) {
      payload.nickname = rawNickname || null;
    }
    if (rawFullName && rawFullName !== String(state.user?.displayName || '')) {
      payload.displayName = rawFullName;
    }

    showErr('');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = isEditing ? 'Saving...' : 'Submitting...';
    }
    try {
      const res = await requestJson('/api/testimonials', {
        method: isEditing ? 'PATCH' : 'POST',
        body: payload,
      });
      const data = res.data;
      if (!res.ok) {
        showErr(data.error || (isEditing ? 'Could not update your review. Please try again.' : 'Could not submit your review. Please try again.'));
        if (res.status === 409) {
          await loadTestimonials({ silent: true });
        }
        return;
      }
      if (data.user && state.user) {
        state.user = { ...state.user, ...data.user };
        saveAuthHint(state.user);
        syncLockAndTopbarUI();
      }
      if (nickEl?.dataset) delete nickEl.dataset.userDirty;
      if (fullEl?.dataset) delete fullEl.dataset.userDirty;
      state.testimonialEditing = false;
      if (el('testimonial-feedback-input')) el('testimonial-feedback-input').value = '';
      if (el('testimonial-feature-select')) el('testimonial-feature-select').value = '';
      setTestimonialRating(0);
      await loadTestimonials({ silent: true });
    } catch {
      showErr(isEditing ? 'Network error while updating your review.' : 'Network error while submitting your review.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = state.testimonialEditing ? 'Save Review Changes' : 'Submit One-Time Review';
      }
    }
  }

  function renderAdminUpdatesList() {
    const listEl = el('admin-updates-list');
    if (!listEl) return;
    const updates = Array.isArray(state.adminData?.updates) ? state.adminData.updates : [];
    if (!updates.length) {
      listEl.innerHTML = '<div class="admin-empty-state">No site updates published yet. Use the form above to post your first release note.</div>';
      return;
    }
    listEl.innerHTML = updates.map(u => {
      const cat = UPDATE_CATEGORY_LABELS[u.category] ? u.category : 'feature';
      const catLabel = UPDATE_CATEGORY_LABELS[cat] || 'Feature';
      return `
        <div class="admin-update-item">
          <div class="admin-update-item-body">
            <div class="updates-badges">
              ${u.isPinned ? '<span class="updates-pin-badge">Pinned</span>' : ''}
              <span class="updates-cat-badge" data-category="${escapeHtml(cat)}">${escapeHtml(catLabel)}</span>
              ${u.versionTag ? `<span class="updates-version-badge">${escapeHtml(u.versionTag)}</span>` : ''}
              <span class="admin-muted-label">${escapeHtml(formatRelativeOrDate(u.createdAt))}</span>
            </div>
            <h3>${escapeHtml(u.title)}</h3>
            <p>${escapeHtml(u.summary)}</p>
          </div>
          <button class="btn btn-sm btn-ghost" type="button" data-admin-action="delete-update" data-update-id="${escapeHtml(u.id)}">Delete</button>
        </div>`;
    }).join('');
  }

  async function handleCreateUpdateSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    setUpdateAdminAlert('');

    const title = String(el('admin-update-title')?.value || '').trim();
    const versionTag = String(el('admin-update-version')?.value || '').trim();
    const category = String(el('admin-update-category')?.value || 'feature').trim().toLowerCase();
    const summary = String(el('admin-update-summary')?.value || '').trim();
    const isPinned = Boolean(el('admin-update-pinned')?.checked);
    const submitBtn = el('admin-publish-update-btn');

    if (title.length < 3 || title.length > 140) {
      setUpdateAdminAlert('Headline must be between 3 and 140 characters.');
      el('admin-update-title')?.focus?.();
      return;
    }
    if (summary.length < 10 || summary.length > 2000) {
      setUpdateAdminAlert('Summary must be between 10 and 2000 characters.');
      el('admin-update-summary')?.focus?.();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Publishing...';
    }

    try {
      const res = await requestJson('/api/admin', {
        method: 'POST',
        body: {
          action: 'create-update',
          title,
          versionTag,
          category,
          summary,
          isPinned,
        },
      });
      const data = res.data;
      if (!res.ok || !data.update) {
        setUpdateAdminAlert(data.error || 'Unable to publish workspace update.');
        return;
      }

      if (el('admin-update-title')) el('admin-update-title').value = '';
      if (el('admin-update-version')) el('admin-update-version').value = '';
      if (el('admin-update-summary')) el('admin-update-summary').value = '';
      if (el('admin-update-pinned')) el('admin-update-pinned').checked = false;
      setUpdateAdminAlert('Workspace update published for all signed-in team members.', 'success');
      await Promise.all([loadAdminDashboard(), loadUpdates({ silent: false })]);
    } catch {
      setUpdateAdminAlert('Network error while publishing workspace update.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Publish Update';
      }
    }
  }

  function getDismissedBannerId() {
    try {
      return globalThis.localStorage?.getItem(BANNER_DISMISSED_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  }

  function dismissLiveAnnouncement() {
    const id = state.activeAnnouncement?.id ? String(state.activeAnnouncement.id) : '';
    try {
      if (id) {
        globalThis.localStorage?.setItem(BANNER_DISMISSED_STORAGE_KEY, id);
      }
    } catch {
      // Ignore storage errors
    }
    const banner = el('live-announcement-banner');
    if (banner) banner.hidden = true;
  }

  function findPinnedAnnouncement(list) {
    if (!Array.isArray(list) || !list.length) return null;
    const pinned = list.filter(
      u => u && String(u.category || '').toLowerCase() === 'announcement' && Boolean(u.isPinned),
    );
    if (!pinned.length) return null;
    pinned.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    return pinned[0] || null;
  }

  function renderLiveAnnouncementBanner(announcement) {
    state.activeAnnouncement = announcement && announcement.summary ? announcement : null;
    const clearBtn = el('admin-banner-clear-btn');
    if (clearBtn) {
      clearBtn.hidden = !state.activeAnnouncement;
    }

    const banner = el('live-announcement-banner');
    if (!banner) return;
    if (!isAuthenticated() || !state.activeAnnouncement) {
      banner.hidden = true;
      if (banner.dataset) delete banner.dataset.bannerId;
      if (el('live-announcement-title')) el('live-announcement-title').textContent = '';
      if (el('live-announcement-text')) el('live-announcement-text').textContent = '';
      return;
    }

    const bannerId = state.activeAnnouncement.id ? String(state.activeAnnouncement.id) : '';
    const dismissedId = getDismissedBannerId();
    if (bannerId && dismissedId && bannerId === dismissedId) {
      banner.hidden = true;
      return;
    }

    if (el('live-announcement-title')) {
      el('live-announcement-title').textContent = String(state.activeAnnouncement.title || 'Live Announcement');
    }
    if (el('live-announcement-text')) {
      el('live-announcement-text').textContent = String(state.activeAnnouncement.summary || '');
    }
    if (banner.dataset) {
      banner.dataset.bannerId = bannerId;
    }
    banner.hidden = false;
  }

  function setBannerAdminAlert(msg = '', tone = 'error') {
    const alertEl = el('admin-banner-alert');
    if (!alertEl) return;
    if (!msg) {
      alertEl.hidden = true;
      alertEl.textContent = '';
      alertEl.classList.remove('is-success');
      return;
    }
    alertEl.hidden = false;
    alertEl.textContent = msg;
    alertEl.classList.toggle('is-success', tone === 'success');
  }

  function formatIdleDuration(idleSec) {
    const sec = Math.max(0, Math.round(Number(idleSec) || 0));
    if (sec < 90) return 'Active now';
    if (sec < 3600) return `Idle ${Math.floor(sec / 60)}m`;
    return `Idle ${Math.floor(sec / 3600)}h`;
  }

  const FLOOR_SECTION_LABELS = Object.freeze({
    payoff: 'Chat Desk Scripts',
    formatter: 'Five9 Chat Formatter',
    quote: 'PIF Quote',
    notes: 'EPIC Notes',
    faqs: 'Customer FAQs',
    scripts: 'Quick-Read Scripts',
    'custom-notes': 'Custom Notes',
    worksheet: 'Five9 Worksheet',
    payroll: 'Payroll Deposit Finder',
    brands: 'Brand Directory',
    bank: 'Bank Lookup',
    'bank-directory': 'Bank Directory',
    phonetics: 'Military Phonetics',
    grammar: 'Grammar Checker',
    profile: 'My Profile',
    admin: 'Admin Center',
    updates: 'Updates',
    home: 'Overview',
    about: 'About JP',
    testimonials: 'Testimonials',
  });

  function inferDeskFromSection(sec) {
    const key = String(sec || '').trim().toLowerCase();
    if (['chat-formatter', 'pif-quote', 'pay-off', 'formatter', 'payoff', 'quote'].includes(key)) return 'chat';
    if (['notes', 'faqs', 'scripts', 'worksheet', 'payroll', 'payroll-deposits', 'custom-notes'].includes(key)) return 'phone';
    if (['bank', 'bank-directory', 'brands', 'phonetics', 'address-guide', 'state-lookup', 'drill', 'grammar'].includes(key)) return 'bank';
    return 'overview';
  }

  function getFloorSectionLabel(sec) {
    const key = String(sec || '').trim().toLowerCase();
    if (!key) return 'Workspace';
    return FLOOR_SECTION_LABELS[key] || getToolLabel(key);
  }

  function renderAdminLiveFloor(snapshotOverride = null) {
    const snapshot = snapshotOverride || globalThis.JPUsage?.getSnapshot?.() || null;
    const users = Array.isArray(snapshot?.onlineUsers) ? snapshot.onlineUsers : [];

    const tabCount = el('admin-tab-live-count');
    if (tabCount) tabCount.textContent = String(users.length);

    const summaryEl = el('admin-live-summary');
    const boardEl = el('admin-live-board');
    if (!summaryEl || !boardEl) return;

    const clearBtn = el('admin-banner-clear-btn');
    if (clearBtn) {
      clearBtn.hidden = !state.activeAnnouncement;
    }

    let activeCount = 0;
    let idleCount = 0;
    let chatCount = 0;
    let phoneCount = 0;
    let refCount = 0;

    for (const u of users) {
      const idle = Math.max(0, Number(u?.idleSec || 0));
      if (idle < 90) activeCount += 1;
      else idleCount += 1;

      const desk = String(u?.desk || inferDeskFromSection(u?.section || u?.tool));
      if (desk === 'chat') chatCount += 1;
      else if (desk === 'phone') phoneCount += 1;
      else refCount += 1;
    }

    summaryEl.innerHTML = `
      <div class="admin-live-stat"><span class="admin-live-stat-label">Online Now</span><strong class="admin-live-stat-val">${users.length}</strong></div>
      <div class="admin-live-stat"><span class="admin-live-stat-label">Active (&lt;90s)</span><strong class="admin-live-stat-val is-ok">${activeCount}</strong></div>
      <div class="admin-live-stat"><span class="admin-live-stat-label">Idle (90s+)</span><strong class="admin-live-stat-val">${idleCount}</strong></div>
      <div class="admin-live-stat"><span class="admin-live-stat-label">Chat Desk</span><strong class="admin-live-stat-val">${chatCount}</strong></div>
      <div class="admin-live-stat"><span class="admin-live-stat-label">Phone Desk</span><strong class="admin-live-stat-val">${phoneCount}</strong></div>
      <div class="admin-live-stat"><span class="admin-live-stat-label">Reference / Other</span><strong class="admin-live-stat-val">${refCount}</strong></div>
    `;

    if (!users.length) {
      boardEl.innerHTML = '<div class="admin-empty-state">No signed-in team members active right now.</div>';
      return;
    }

    boardEl.innerHTML = users.map(u => {
      const displayName = getSafePublicName(u);
      const role = u?.role === 'admin' ? 'Admin' : 'Agent';
      const desk = String(u?.desk || inferDeskFromSection(u?.section || u?.tool));
      const deskLabel = getDeskLabel(desk);
      const sectionLabel = getFloorSectionLabel(u?.section || u?.tool);
      const noteLabel = u?.noteId ? getNoteTitle(u.noteId) : '';
      const idleSec = Math.max(0, Number(u?.idleSec || 0));
      const idleLabel = formatIdleDuration(idleSec);
      const idleClass = idleSec >= 90 ? 'is-idle' : 'is-active';
      const initials = getInitials(displayName, '');
      return `
        <article class="admin-live-card">
          <div class="admin-live-card-top">
            ${renderAvatarMarkup(u?.avatarKey, initials, 'admin-live-avatar')}
            <div class="admin-live-card-identity">
              <div class="admin-live-card-name-row">
                <strong>${escapeHtml(displayName)}</strong>
                <span class="admin-role-pill ${u?.role === 'admin' ? 'is-admin' : ''}">${escapeHtml(role)}</span>
              </div>
              <div class="admin-live-card-desk">${escapeHtml(deskLabel)} - ${escapeHtml(sectionLabel)}</div>
            </div>
            <span class="admin-idle-pill ${idleClass}">${escapeHtml(idleLabel)}</span>
          </div>
          ${noteLabel ? `<div class="admin-live-card-note">Template: ${escapeHtml(noteLabel)}</div>` : ''}
        </article>`;
    }).join('');
  }

  function startAdminLiveFloorPoll() {
    if (state.adminLivePollTimer || !isAdmin() || typeof setInterval !== 'function') return;
    state.adminLivePollTimer = setInterval(() => {
      const activeSection = globalThis.JPWorkspaceRouter?.getCurrentSection?.() || '';
      if (activeSection !== 'admin' || !isAdmin()) {
        stopAdminLiveFloorPoll();
        return;
      }
      renderAdminLiveFloor();
      globalThis.JPUsage?.refresh?.();
    }, 15000);
  }

  function stopAdminLiveFloorPoll() {
    if (state.adminLivePollTimer) {
      clearInterval(state.adminLivePollTimer);
      state.adminLivePollTimer = null;
    }
  }

  function setAdminMobileCompanion(enabled, { persist = true } = {}) {
    const on = Boolean(enabled);
    state.adminMobileCompanion = on;
    if (persist) {
      writeSessionValue(ADMIN_MOBILE_COMPANION_STORAGE_KEY, on ? 'true' : 'false');
    }

    const adminView = el('adminview');
    adminView?.classList?.toggle('is-mobile-companion', on);

    const toggleBtn = el('admin-mobile-companion-btn');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      toggleBtn.classList?.toggle('is-active', on);
      toggleBtn.textContent = on ? 'Exit Mobile View' : 'Mobile View';
    }

    const banner = el('admin-mobile-companion-banner');
    if (banner) {
      banner.hidden = !on;
    }

    if (on) {
      renderAdminLiveFloor();
    }
  }

  async function handleCreateBannerSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    setBannerAdminAlert('');

    const title = String(el('admin-banner-title')?.value || '').trim();
    const message = String(el('admin-banner-message')?.value || '').trim();
    const submitBtn = el('admin-banner-submit-btn');

    if (title.length < 3 || title.length > 140) {
      setBannerAdminAlert('Headline must be between 3 and 140 characters.');
      el('admin-banner-title')?.focus?.();
      return;
    }
    if (message.length < 3 || message.length > 600) {
      setBannerAdminAlert('Announcement message must be between 3 and 600 characters.');
      el('admin-banner-message')?.focus?.();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Pushing...';
    }

    try {
      const res = await requestJson('/api/admin', {
        method: 'POST',
        body: {
          action: 'create-update',
          title,
          versionTag: '',
          category: 'announcement',
          summary: message,
          isPinned: true,
        },
      });
      const data = res.data;
      if (!res.ok || !data.update) {
        setBannerAdminAlert(data.error || 'Unable to push live banner.');
        return;
      }

      if (el('admin-banner-title')) el('admin-banner-title').value = '';
      if (el('admin-banner-message')) el('admin-banner-message').value = '';
      renderLiveAnnouncementBanner(data.update);
      setBannerAdminAlert('Live announcement banner pushed to all online agents.', 'success');
      await Promise.all([loadAdminDashboard(), loadUpdates({ silent: false })]);
    } catch {
      setBannerAdminAlert('Network error while pushing live banner.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Push Live Banner';
      }
    }
  }

  async function handleClearBannerClick() {
    setBannerAdminAlert('');
    const clearBtn = el('admin-banner-clear-btn');
    if (clearBtn) {
      clearBtn.disabled = true;
      clearBtn.textContent = 'Clearing...';
    }
    try {
      const res = await requestJson('/api/admin', {
        method: 'POST',
        body: { action: 'admin-clear-banner' },
      });
      const data = res.data;
      if (!res.ok) {
        setBannerAdminAlert(data.error || 'Unable to clear live banner.');
        return;
      }
      renderLiveAnnouncementBanner(null);
      setBannerAdminAlert('Active announcement banner cleared.', 'success');
      await Promise.all([loadAdminDashboard(), loadUpdates({ silent: true })]);
    } catch {
      setBannerAdminAlert('Network error while clearing banner.');
    } finally {
      if (clearBtn) {
        clearBtn.disabled = false;
        clearBtn.textContent = 'Clear Active Banner';
      }
    }
  }

  function setAdminTab(tab) {
    const next = ['analytics', 'live', 'invites', 'users', 'updates'].includes(tab) ? tab : 'analytics';
    state.activeAdminTab = next;

    const tabs = {
      analytics: { btn: 'admin-tab-analytics', panel: 'admin-panel-analytics' },
      live: { btn: 'admin-tab-live', panel: 'admin-panel-live' },
      invites: { btn: 'admin-tab-invites', panel: 'admin-panel-invites' },
      users: { btn: 'admin-tab-users', panel: 'admin-panel-users' },
      updates: { btn: 'admin-tab-updates', panel: 'admin-panel-updates' },
    };

    if (next === 'live') {
      renderAdminLiveFloor();
      globalThis.JPUsage?.refresh?.();
    }

    for (const [key, cfg] of Object.entries(tabs)) {
      const btn = el(cfg.btn);
      const panel = el(cfg.panel);
      const active = key === next;
      if (btn) {
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      }
      if (panel) panel.hidden = !active;
    }
  }

  function renderToolBars(tools = []) {
    const container = el('admin-tools-chart');
    if (!container) return;
    if (!tools.length) {
      container.innerHTML = '<div class="admin-empty-state">No tool usage events recorded in the last 30 days yet.</div>';
      return;
    }
    const maxCount = Math.max(1, ...tools.map(t => t.count));
    container.innerHTML = tools.map(t => {
      const widthPct = Math.max(6, Math.round((t.count / maxCount) * 100));
      const label = escapeHtml(getToolLabel(t.toolKey));
      const deskLabel = escapeHtml(getDeskLabel(t.desk));
      const share = Number.isFinite(t.sharePct) ? `${t.sharePct}%` : '0%';
      return `
        <div class="admin-bar-row">
          <div class="admin-bar-meta">
            <div class="admin-bar-name">
              <span>${label}</span>
              <span class="admin-desk-tag">${deskLabel}</span>
            </div>
            <span class="admin-bar-count">${t.count.toLocaleString()} uses (${share}, ${t.uniqueUsers} ${t.uniqueUsers === 1 ? 'agent' : 'agents'})</span>
          </div>
          <div class="admin-bar-track">
            <div class="admin-bar-fill" data-pct="${widthPct}"></div>
          </div>
        </div>`;
    }).join('');
    container.querySelectorAll?.('.admin-bar-fill[data-pct]').forEach(bar => {
      bar.style.width = `${bar.dataset.pct}%`;
    });
  }

  function renderNoteBars(topNotes = []) {
    const container = el('admin-notes-chart');
    if (!container) return;
    if (!topNotes.length) {
      container.innerHTML = '<div class="admin-empty-state">No EPIC note copy events recorded in the last 30 days yet.</div>';
      return;
    }
    const maxCount = Math.max(1, ...topNotes.map(n => n.count));
    container.innerHTML = topNotes.map(n => {
      const widthPct = Math.max(6, Math.round((n.count / maxCount) * 100));
      const title = escapeHtml(getNoteTitle(n.noteId));
      return `
        <div class="admin-bar-row">
          <div class="admin-bar-meta">
            <div class="admin-bar-name">
              <span>${title}</span>
            </div>
            <span class="admin-bar-count">${n.count.toLocaleString()} (${n.uniqueUsers} ${n.uniqueUsers === 1 ? 'agent' : 'agents'})</span>
          </div>
          <div class="admin-bar-track">
            <div class="admin-bar-fill" data-pct="${widthPct}"></div>
          </div>
        </div>`;
    }).join('');
    container.querySelectorAll?.('.admin-bar-fill[data-pct]').forEach(bar => {
      bar.style.width = `${bar.dataset.pct}%`;
    });
  }

  function renderDailyTrendAndDesks(analytics = {}, redisTotals = null) {
    const chart = el('admin-daily-chart');
    const daily = Array.isArray(analytics.dailyTrend) ? analytics.dailyTrend : [];
    if (chart) {
      const maxDay = Math.max(1, ...daily.map(d => d.count));
      chart.innerHTML = daily.map(d => {
        const heightPct = d.count > 0 ? Math.max(10, Math.round((d.count / maxDay) * 100)) : 4;
        const shortDay = d.date.slice(5);
        return `
          <div class="admin-trend-col" title="${escapeHtml(d.date)} UTC: ${d.count} actions">
            <div class="admin-trend-bar" data-pct="${heightPct}"></div>
            <span class="admin-trend-label">${escapeHtml(shortDay)}</span>
          </div>`;
      }).join('');
      chart.querySelectorAll?.('.admin-trend-bar[data-pct]').forEach(bar => {
        bar.style.height = `${bar.dataset.pct}%`;
      });
    }

    const split = el('admin-desk-breakdown');
    if (split) {
      const d = analytics.deskBreakdown || {};
      const toolCounts = new Map(
        (Array.isArray(analytics.tools) ? analytics.tools : []).map(t => [t.toolKey, Number(t.count || 0)])
      );
      const items = [
        ['Chat Desk', d.chat || 0],
        ['Phone Desk', d.phone || 0],
        ['Brand Directory', toolCounts.get('brand-directory') || 0],
        ['Payroll Deposit Finder', toolCounts.get('payroll-deposits') || 0],
        ['Bank Lookup', toolCounts.get('bank-lookup') || 0],
        ['Bank Directory', toolCounts.get('bank-directory') || 0],
        ['Reference & Bank Total', d.bank || 0],
        ['Redis All-Time', redisTotals?.totalUses ?? '-'],
      ];
      split.innerHTML = items.map(([label, val]) => `
        <div class="admin-split-tile">
          <span>${escapeHtml(label)}</span>
          <strong>${typeof val === 'number' ? val.toLocaleString() : escapeHtml(val)}</strong>
        </div>`).join('');
    }
  }

  function renderRecentFeed(recentEvents = []) {
    const feed = el('admin-recent-events');
    if (!feed) return;
    if (!recentEvents.length) {
      feed.innerHTML = '<div class="admin-empty-state">Recent team tool activity will appear here once agents start working inside the desks.</div>';
      return;
    }
    feed.innerHTML = recentEvents.map(ev => {
      const nameRaw = ev.displayName || 'Agent';
      const name = escapeHtml(nameRaw);
      const avatarHtml = renderAvatarMarkup(ev.avatarKey, getInitials(nameRaw, ''), 'admin-feed-avatar');
      const actionDesc = ev.noteId
        ? `${escapeHtml(getToolLabel(ev.toolKey))}: ${escapeHtml(getNoteTitle(ev.noteId))}`
        : escapeHtml(getToolLabel(ev.toolKey));
      const timeText = escapeHtml(formatRelativeOrDate(ev.createdAt));
      return `
        <div class="admin-feed-item">
          <div class="admin-feed-person">
            ${avatarHtml}
            <div class="admin-feed-main">
              <strong>${name}</strong>
              <span>${escapeHtml(getDeskLabel(ev.desk))} &middot; ${actionDesc}</span>
            </div>
          </div>
          <span class="admin-feed-time">${timeText}</span>
        </div>`;
    }).join('');
  }

  function renderInvitesTable() {
    const tbody = el('admin-invites-tbody');
    if (!tbody) return;
    const invites = Array.isArray(state.adminData?.invites) ? state.adminData.invites : [];
    const filtered = state.inviteFilter === 'all'
      ? invites
      : invites.filter(inv => inv.effectiveStatus === state.inviteFilter);

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="admin-empty-state">No invite codes match this filter yet. Generate one above to onboard an agent.</div></td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(inv => {
      const eff = escapeHtml(inv.effectiveStatus);
      const canRevoke = inv.effectiveStatus === 'active';
      const inviteUrl = buildInviteShareUrl(inv.code);
      return `
        <tr>
          <td class="admin-code-cell">${escapeHtml(inv.code)}</td>
          <td>${escapeHtml(inv.label || 'Standard Agent Invite')}</td>
          <td><span class="admin-status-pill" data-status="${eff}">${eff}</span></td>
          <td>${escapeHtml(inv.usedByEmail || '-')}</td>
          <td>${inv.expiresAt ? escapeHtml(formatRelativeOrDate(inv.expiresAt)) : 'No expiry'}</td>
          <td>${escapeHtml(formatRelativeOrDate(inv.createdAt))}</td>
          <td>
            <div class="admin-row-actions">
              ${canRevoke ? `<button class="btn btn-sm btn-ghost" type="button" data-admin-action="copy-invite" data-invite-url="${escapeHtml(inviteUrl)}">Copy Link</button>` : ''}
              ${canRevoke ? `<button class="btn btn-sm btn-ghost" type="button" data-admin-action="revoke-invite" data-invite-id="${escapeHtml(inv.id)}">Revoke</button>` : '<span class="admin-muted-label">Closed</span>'}
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function renderUsersTable() {
    const tbody = el('admin-users-tbody');
    if (!tbody) return;
    const users = Array.isArray(state.adminData?.users) ? state.adminData.users : [];
    const q = state.userSearch.trim().toLowerCase();
    const filtered = q
      ? users.filter(u =>
        String(u.displayName || '').toLowerCase().includes(q) ||
        String(u.nickname || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.inviteCode || '').toLowerCase().includes(q) ||
        formatAgentTypeLabel(u.agentType).toLowerCase().includes(q)
      )
      : users;

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="admin-empty-state">No team members match your filter yet.</div></td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(u => {
      const isTargetAdmin = u.role === 'admin';
      const nextStatus = u.status === 'active' ? 'suspended' : 'active';
      const actionLabel = u.status === 'active' ? 'Suspend' : 'Reactivate';
      const avatarHtml = renderAvatarMarkup(u.avatarKey, getInitials(u.displayName, u.email), 'admin-user-avatar');
      const hasActiveTimeout = Boolean(u.timeout && u.timeout.until && new Date(u.timeout.until).getTime() > Date.now());
      const timeoutScopeShort = u.timeout?.scope === 'chat' ? 'Chat' : u.timeout?.scope === 'phone' ? 'Phone' : 'Both';
      const timeoutBadgeHtml = hasActiveTimeout
        ? `<span class="admin-status-pill" data-status="timed-out" title="Timed out (${escapeHtml(formatTimeoutDurationLabel(u.timeout.durationValue, u.timeout.durationUnit))})">Timed Out: ${timeoutScopeShort}</span>`
        : '';
      return `
        <tr>
          <td>
            <div class="admin-user-identity">
              ${avatarHtml}
              <div class="admin-user-cell">
                <strong>${escapeHtml(u.displayName)}</strong>
                <span class="admin-user-email">${escapeHtml(u.email)}</span>
              </div>
            </div>
          </td>
          <td>
            <div class="admin-user-role-stack">
              <span class="admin-status-pill" data-status="${escapeHtml(u.role)}">${escapeHtml(u.role)}</span>
              ${renderAgentTypeBadge(u.agentType)}
            </div>
          </td>
          <td><span class="admin-status-pill" data-status="${escapeHtml(u.status)}">${escapeHtml(u.status)}</span>${timeoutBadgeHtml}</td>
          <td class="admin-code-cell">${escapeHtml(u.inviteCode || (isTargetAdmin ? 'Admin Bootstrap' : '-'))}</td>
          <td>${Number(u.events30d || 0).toLocaleString()}</td>
          <td>${escapeHtml(formatRelativeOrDate(u.lastActiveAt))}</td>
          <td>
            <div class="admin-user-actions-cell">
              <button class="btn btn-sm btn-ghost" type="button" data-admin-action="view-user-stats" data-user-id="${escapeHtml(u.id)}">Stats</button>
              <button class="btn btn-sm btn-ghost" type="button" data-admin-action="manage-user" data-user-id="${escapeHtml(u.id)}">Manage</button>
              ${isTargetAdmin
    ? '<span class="admin-muted-label">Protected</span>'
    : `<button class="btn btn-sm btn-ghost" type="button" data-admin-action="toggle-user-status" data-user-id="${escapeHtml(u.id)}" data-next-status="${nextStatus}">${actionLabel}</button>`}
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function renderAdminDashboard(data) {
    if (!data) return;
    state.adminData = data;
    const s = data.summary || {};

    if (el('admin-kpi-users-val')) el('admin-kpi-users-val').textContent = String(s.activeUsers ?? 0);
    if (el('admin-kpi-users-sub')) el('admin-kpi-users-sub').textContent = `${s.totalUsers ?? 0} registered (${s.suspendedUsers ?? 0} suspended)`;
    if (el('admin-kpi-invites-val')) el('admin-kpi-invites-val').textContent = String(s.activeInvites ?? 0);
    if (el('admin-kpi-invites-sub')) el('admin-kpi-invites-sub').textContent = `${s.usedInvites ?? 0} redeemed, ${s.revokedInvites ?? 0} revoked`;
    if (el('admin-kpi-events-val')) el('admin-kpi-events-val').textContent = Number(s.totalToolUses30d || 0).toLocaleString();
    if (el('admin-kpi-events-sub')) el('admin-kpi-events-sub').textContent = `${Number(s.totalNoteUses30d || 0).toLocaleString()} EPIC note copies`;
    if (el('admin-kpi-top-tool-val')) el('admin-kpi-top-tool-val').textContent = s.topToolKey ? getToolLabel(s.topToolKey) : 'No data yet';
    if (el('admin-kpi-top-tool-sub')) {
      el('admin-kpi-top-tool-sub').textContent = s.topToolKey
        ? `${s.topToolCount} uses (${s.topToolSharePct}% share)`
        : 'Waiting for first events';
    }
    const vs = data.visitorStats || {};
    if (el('admin-kpi-visitors-val')) {
      el('admin-kpi-visitors-val').textContent = Number(vs.total || 0).toLocaleString();
    }
    if (el('admin-kpi-visitors-sub')) {
      el('admin-kpi-visitors-sub').textContent = `${Number(vs.today || 0).toLocaleString()} today \u00b7 ${Number(vs.last7d || 0).toLocaleString()} (7d) \u00b7 ${Number(vs.guests || 0).toLocaleString()} guests`;
    }

    if (el('admin-tab-invites-count')) el('admin-tab-invites-count').textContent = String(data.invites?.length || 0);
    if (el('admin-tab-users-count')) el('admin-tab-users-count').textContent = String(data.users?.length || 0);
    if (el('admin-tab-updates-count')) el('admin-tab-updates-count').textContent = String(data.updates?.length || 0);
    if (el('admin-last-updated') && data.generatedAt) {
      el('admin-last-updated').textContent = 'Updated ' + formatRelativeOrDate(data.generatedAt);
    }

    renderToolBars(data.analytics?.tools || []);
    renderNoteBars(data.analytics?.topNotes || []);
    renderDailyTrendAndDesks(data.analytics || {}, data.redisTotals);
    renderRecentFeed(data.analytics?.recentEvents || []);
    renderAllSiteUsage(data.allSiteUsage || null);
    renderInvitesTable();
    renderUsersTable();
    renderAdminUpdatesList();
  }

  function renderAllSiteUsage(allSite) {
    const kpisEl = el('admin-all-site-kpis');
    const toolsBody = el('admin-all-tools-body');
    const pagesBody = el('admin-all-pages-body');
    if (!kpisEl && !toolsBody && !pagesBody) return;

    const totals = allSite?.totals || {};
    const toolsList = Array.isArray(allSite?.tools) ? allSite.tools : [];
    const pagesList = Array.isArray(allSite?.pages) ? allSite.pages : [];

    if (kpisEl) {
      kpisEl.innerHTML = [
        `<span class="admin-all-site-kpi-pill">All Tool Uses: <strong>${Number(totals.allToolUses || 0).toLocaleString()}</strong></span>`,
        `<span class="admin-all-site-kpi-pill">Signed-In Tool Uses: <strong>${Number(totals.signedInToolUses || 0).toLocaleString()}</strong></span>`,
        `<span class="admin-all-site-kpi-pill">Public / Guest Tool Uses: <strong>${Number(totals.guestToolUses || 0).toLocaleString()}</strong></span>`,
        `<span class="admin-all-site-kpi-pill">All Page Views: <strong>${Number(totals.allPageViews || 0).toLocaleString()}</strong></span>`,
        `<span class="admin-all-site-kpi-pill">Signed-In Views: <strong>${Number(totals.signedInPageViews || 0).toLocaleString()}</strong></span>`,
        `<span class="admin-all-site-kpi-pill">Public / Guest Views: <strong>${Number(totals.guestPageViews || 0).toLocaleString()}</strong></span>`,
      ].join('');
    }

    if (toolsBody) {
      if (!toolsList.length) {
        toolsBody.innerHTML = '<tr><td colspan="4" class="admin-muted-label">No all-time tool counters recorded yet.</td></tr>';
      } else {
        toolsBody.innerHTML = toolsList.map(item => `
          <tr>
            <td>${escapeHtml(item.label || item.key)}</td>
            <td class="is-num"><strong>${Number(item.total || 0).toLocaleString()}</strong></td>
            <td class="is-num">${Number(item.signedIn || 0).toLocaleString()}</td>
            <td class="is-num">${Number(item.guest || 0).toLocaleString()}</td>
          </tr>
        `).join('');
      }
    }

    if (pagesBody) {
      if (!pagesList.length) {
        pagesBody.innerHTML = '<tr><td colspan="4" class="admin-muted-label">No page view counters recorded yet.</td></tr>';
      } else {
        pagesBody.innerHTML = pagesList.map(item => `
          <tr>
            <td>${escapeHtml(item.label || item.section)}</td>
            <td class="is-num"><strong>${Number(item.total || 0).toLocaleString()}</strong></td>
            <td class="is-num">${Number(item.signedIn || 0).toLocaleString()}</td>
            <td class="is-num">${Number(item.guest || 0).toLocaleString()}</td>
          </tr>
        `).join('');
      }
    }
  }

  function buildInviteShareUrl(code) {
    const origin = globalThis.location?.origin || '';
    const pathname = globalThis.location?.pathname || '/';
    return `${origin}${pathname}#login?invite=${encodeURIComponent(code)}`;
  }

  async function loadAdminDashboard() {
    if (!isAdmin() || typeof globalThis.fetch !== 'function') return null;
    const refreshBtn = el('admin-refresh-btn');
    if (refreshBtn) refreshBtn.disabled = true;
    state.adminLoading = true;

    try {
      const res = await requestJson('/api/admin', {
        method: 'GET',
        cache: 'no-store',
      });
      const data = res.data;
      if (!res.ok) {
        showAccessNotice(data.error || 'Could not load admin dashboard.');
        return null;
      }
      renderAdminDashboard(data);
      return data;
    } catch {
      showAccessNotice('Network error while loading admin dashboard.');
      return null;
    } finally {
      state.adminLoading = false;
      if (refreshBtn) refreshBtn.disabled = false;
    }
  }

  async function handleCreateInviteSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const label = String(el('admin-invite-label')?.value || '').trim();
    const rawExp = String(el('admin-invite-expiry')?.value || '');
    const expiresInDays = rawExp ? Number(rawExp) : null;
    const submitBtn = el('admin-generate-invite-btn');

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Generating...';
    }

    try {
      const res = await requestJson('/api/admin', {
        method: 'POST',
        body: { action: 'create-invite', label, expiresInDays },
      });
      const data = res.data;
      if (!res.ok || !data.invite) {
        showAccessNotice(data.error || 'Unable to generate invite code.');
        return;
      }

      if (el('admin-invite-label')) el('admin-invite-label').value = '';
      const banner = el('admin-new-invite-banner');
      if (banner) {
        banner.hidden = false;
        banner.dataset.code = data.invite.code;
        if (el('admin-new-invite-code')) el('admin-new-invite-code').textContent = data.invite.code;
      }
      await loadAdminDashboard();
    } catch {
      showAccessNotice('Network error while generating invite code.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Generate Invite Code';
      }
    }
  }

  async function handleAdminActionClick(e) {
    const target = e.target?.closest?.('[data-admin-action]');
    if (!target) return;
    const action = target.dataset.adminAction;

    if (action === 'copy-invite') {
      const url = target.dataset.inviteUrl || '';
      const copied = await copyTextToClipboard(url);
      target.textContent = copied ? 'Copied Link!' : 'Copy Failed';
      setTimeout(() => { target.textContent = 'Copy Link'; }, 1600);
      return;
    }

    if (action === 'revoke-invite') {
      const inviteId = Number(target.dataset.inviteId);
      if (!inviteId) return;
      target.disabled = true;
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: { action: 'revoke-invite', inviteId },
        });
        if (!res.ok) {
          const data = res.data;
          showAccessNotice(data.error || 'Could not revoke invite code.');
        }
        await loadAdminDashboard();
      } catch {
        showAccessNotice('Network error revoking invite code.');
      } finally {
        target.disabled = false;
      }
      return;
    }

    if (action === 'view-user-stats') {
      const userId = target.dataset.userId || '';
      if (userId) openAdminUserStatsModal(userId);
      return;
    }

    if (action === 'manage-user') {
      const userId = target.dataset.userId || '';
      if (userId) openAdminManageUserModal(userId);
      return;
    }

    if (action === 'toggle-user-status') {
      const userId = target.dataset.userId || '';
      const status = target.dataset.nextStatus || '';
      if (!userId || !status) return;
      target.disabled = true;
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: { action: 'update-user-status', userId, status },
        });
        const data = res.data;
        if (!res.ok) {
          showAccessNotice(data.error || 'Could not update user status.');
        }
        await loadAdminDashboard();
      } catch {
        showAccessNotice('Network error updating user status.');
      } finally {
        target.disabled = false;
      }
      return;
    }

    if (action === 'delete-update') {
      const updateId = Number(target.dataset.updateId);
      if (!updateId) return;
      target.disabled = true;
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: { action: 'delete-update', updateId },
        });
        if (!res.ok) {
          const data = res.data;
          setUpdateAdminAlert(data.error || 'Could not remove workspace update.');
        } else {
          setUpdateAdminAlert('');
        }
        await Promise.all([loadAdminDashboard(), loadUpdates({ silent: false })]);
      } catch {
        setUpdateAdminAlert('Network error removing workspace update.');
      } finally {
        target.disabled = false;
      }
    }
  }

  function bindPasswordToggle(btnId, inputId) {
    const btn = el(btnId);
    const input = el(inputId);
    if (!btn || !input) return;
    btn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'Show' : 'Hide';
      btn.setAttribute('aria-pressed', showing ? 'false' : 'true');
    });
  }

  let managedAdminUserId = null;
  let managedAdminAvatarKey = null;
  let managedDeleteConfirmArmed = false;

  function setAdminManageAlert(msg = '', tone = '') {
    const alertEl = el('admin-manage-alert');
    if (!alertEl) return;
    alertEl.textContent = msg;
    alertEl.hidden = !msg;
    alertEl.classList?.remove?.('is-error', 'is-success');
    if (tone === 'error') alertEl.classList?.add?.('is-error');
    if (tone === 'success') alertEl.classList?.add?.('is-success');
  }

  function renderAdminManageAvatarGrid() {
    const grid = el('admin-manage-avatar-grid');
    if (!grid) return;
    const options = [{ key: null, label: 'Initials' }, ...AVATAR_CATALOG];
    grid.innerHTML = options.map(opt => {
      const isSelected = (opt.key || null) === (managedAdminAvatarKey || null);
      const thumb = opt.key
        ? `<img src="assets/avatars/${escapeHtml(opt.key)}.png" alt="${escapeHtml(opt.label)}">`
        : '<span class="admin-user-avatar" style="width:30px;height:30px;font-size:11px;">AA</span>';
      return `<button type="button" class="admin-manage-avatar-tile ${isSelected ? 'is-selected' : ''}" data-manage-avatar="${escapeHtml(opt.key || '')}" role="radio" aria-checked="${isSelected ? 'true' : 'false'}">${thumb}<span>${escapeHtml(opt.label)}</span></button>`;
    }).join('');
  }

  function openAdminManageUserModal(userId) {
    const modal = el('admin-manage-user-modal');
    const users = Array.isArray(state.adminData?.users) ? state.adminData.users : [];
    const targetUser = users.find(u => u.id === userId);
    if (!modal || !targetUser) return;

    managedAdminUserId = targetUser.id;
    managedAdminAvatarKey = targetUser.avatarKey || null;
    managedDeleteConfirmArmed = false;
    setAdminManageAlert('');

    if (el('admin-manage-user-title')) el('admin-manage-user-title').textContent = `Manage ${targetUser.displayName || 'User'}`;
    if (el('admin-manage-user-email')) el('admin-manage-user-email').textContent = targetUser.email || '';
    if (el('admin-manage-name')) el('admin-manage-name').value = targetUser.displayName || '';
    if (el('admin-manage-role')) {
      el('admin-manage-role').value = targetUser.role === 'admin' ? 'admin' : 'agent';
      el('admin-manage-role').disabled = targetUser.id === state.user?.id;
    }
    if (el('admin-manage-agent-type')) {
      el('admin-manage-agent-type').value = targetUser.agentType || '';
    }
    if (el('admin-manage-new-password')) {
      el('admin-manage-new-password').value = '';
      el('admin-manage-new-password').type = 'password';
    }
    if (el('admin-manage-toggle-pw')) el('admin-manage-toggle-pw').textContent = 'Show';

    const dangerZone = el('admin-manage-danger-zone');
    const delBtn = el('admin-manage-delete-user-btn');
    const isSelf = targetUser.id === state.user?.id;
    const isTargetAdmin = targetUser.role === 'admin';
    if (dangerZone) dangerZone.hidden = isSelf || isTargetAdmin;
    if (delBtn) {
      delBtn.disabled = isSelf || isTargetAdmin;
      delBtn.textContent = 'Remove User';
    }

    const timeoutForm = el('admin-manage-timeout-form');
    const timeoutStatus = el('admin-manage-timeout-status');
    const clearTimeoutBtn = el('admin-manage-clear-timeout-btn');
    if (timeoutForm) timeoutForm.hidden = isSelf || isTargetAdmin;
    const activeTo = targetUser.timeout && targetUser.timeout.until && new Date(targetUser.timeout.until).getTime() > Date.now()
      ? targetUser.timeout
      : null;
    if (el('admin-manage-timeout-scope')) el('admin-manage-timeout-scope').value = activeTo?.scope || 'chat';
    if (el('admin-manage-timeout-value')) el('admin-manage-timeout-value').value = String(activeTo?.durationValue || 1);
    if (el('admin-manage-timeout-unit')) el('admin-manage-timeout-unit').value = activeTo?.durationUnit || 'hour';
    if (el('admin-manage-timeout-reason')) el('admin-manage-timeout-reason').value = activeTo?.reason || '';
    if (timeoutStatus) {
      if (activeTo) {
        timeoutStatus.textContent = `Active: ${formatTimeoutScopeLabel(activeTo.scope)} (${formatTimeoutRemaining(activeTo.until)} left)`;
        timeoutStatus.hidden = false;
      } else {
        timeoutStatus.textContent = '';
        timeoutStatus.hidden = true;
      }
    }
    if (clearTimeoutBtn) clearTimeoutBtn.hidden = !activeTo;

    const secSection = el('admin-manage-security-section');
    const ipStatus = el('admin-manage-ip-status');
    const ipMeta = el('admin-manage-ip-meta');
    const ipBlocked = el('admin-manage-ip-blocked');
    const toggleIpBtn = el('admin-manage-toggle-iplock-btn');
    const resetIpBtn = el('admin-manage-reset-ip-btn');
    const forceLogoutBtn = el('admin-manage-force-logout-btn');
    const sec = targetUser.security || {};
    const ipLockOn = sec.ipLockEnabled !== false;
    if (secSection) secSection.hidden = isSelf || isTargetAdmin;
    if (ipStatus) {
      ipStatus.textContent = !ipLockOn
        ? 'IP Lock: Off'
        : sec.hasTrustedIp
          ? `Locked: ${sec.trustedLocation || 'Trusted Network'}`
          : 'IP Lock: Waiting for next login';
    }
    if (ipMeta) {
      ipMeta.textContent = !ipLockOn
        ? 'IP lock is disabled for this user. Single active session lock remains active.'
        : sec.hasTrustedIp
          ? `Bound to ${sec.trustedLocation || 'Trusted Network'}. Logins from a different IP are blocked until you click Reset Trusted IP.`
          : 'Will automatically lock to this user\'s IP on their next login or active session check.';
    }
    if (ipBlocked) {
      if (sec.lastBlockedLocation && sec.lastBlockedAt) {
        ipBlocked.textContent = `Last blocked attempt: ${sec.lastBlockedLocation} (${formatTimeAgo(sec.lastBlockedAt)})`;
        ipBlocked.hidden = false;
      } else {
        ipBlocked.textContent = '';
        ipBlocked.hidden = true;
      }
    }
    if (toggleIpBtn) {
      toggleIpBtn.textContent = ipLockOn ? 'Disable IP Lock' : 'Enable IP Lock';
      toggleIpBtn.dataset.nextEnabled = ipLockOn ? 'false' : 'true';
    }
    if (resetIpBtn) resetIpBtn.disabled = !sec.hasTrustedIp && !sec.lastBlockedLocation;
    if (forceLogoutBtn) forceLogoutBtn.disabled = isSelf;

    renderAdminManageAvatarGrid();
    modal.hidden = false;
    el('admin-manage-name')?.focus?.();
  }

  function closeAdminManageUserModal() {
    managedAdminUserId = null;
    managedDeleteConfirmArmed = false;
    setAdminManageAlert('');
    if (el('admin-manage-user-modal')) el('admin-manage-user-modal').hidden = true;
  }

  function setAdminUserStatsWindow(win) {
    const next = ['today', '7d', '30d', 'all'].includes(win) ? win : 'all';
    state.adminUserStatsWindow = next;
    renderAdminUserStatsModal();
  }

  function renderAdminUserStatsModal() {
    const modal = el('admin-user-stats-modal');
    if (!modal) return;
    const stats = state.adminUserStats;
    const profile = stats?.profile || {};
    const summary = stats?.summary || {};
    const winKey = state.adminUserStatsWindow || 'all';
    const winData = stats?.windows?.[winKey] || stats?.windows?.all || {
      totalUses: 0,
      noteCopies: 0,
      chatUses: 0,
      phoneUses: 0,
      referenceUses: 0,
      topTools: [],
      topNotations: [],
    };

    const displayName = String(profile.displayName || 'Team Member');
    const nickTag = profile.nickname ? ` (Public: ${profile.nickname})` : '';
    const avatarEl = el('admin-ustats-avatar');
    if (avatarEl) {
      applyAvatarToElement(avatarEl, profile.avatarKey, getInitials(displayName, profile.email));
    }
    if (el('admin-ustats-name')) {
      el('admin-ustats-name').textContent = `${displayName} Statistics`;
    }
    if (el('admin-ustats-meta')) {
      const joined = formatMemberTenure(summary.memberSince || profile.createdAt);
      const lastSeen = profile.lastSignInAt ? formatRelativeOrDate(profile.lastSignInAt) : 'Never';
      el('admin-ustats-meta').textContent = `${profile.email || ''}${nickTag} | Joined: ${joined} | Last active: ${lastSeen}`;
    }

    const playstyleEl = el('admin-ustats-playstyle');
    if (playstyleEl) {
      if (stats?.playstyle?.title) {
        playstyleEl.textContent = stats.playstyle.title;
        playstyleEl.hidden = false;
      } else {
        playstyleEl.hidden = true;
      }
    }

    const statusEl = el('admin-ustats-status');
    if (statusEl) {
      statusEl.textContent = state.adminUserStatsLoading
        ? 'Loading activity history...'
        : (state.adminUserStatsError || '');
    }

    const tabsWrap = el('admin-ustats-tabs');
    if (tabsWrap && typeof tabsWrap.querySelectorAll === 'function') {
      tabsWrap.querySelectorAll('[data-ustats-window]').forEach(btn => {
        const active = btn.dataset?.ustatsWindow === winKey;
        btn.classList?.toggle?.('active', active);
        btn.setAttribute?.('aria-selected', active ? 'true' : 'false');
      });
    }

    const kpisEl = el('admin-ustats-kpis');
    if (kpisEl) {
      kpisEl.innerHTML = `
        <div class="admin-live-stat"><span class="admin-live-stat-label">Window Actions</span><strong class="admin-live-stat-val">${Number(winData.totalUses || 0).toLocaleString()}</strong></div>
        <div class="admin-live-stat"><span class="admin-live-stat-label">All-Time Total</span><strong class="admin-live-stat-val">${Number(summary.totalAllTimeUses || 0).toLocaleString()}</strong></div>
        <div class="admin-live-stat"><span class="admin-live-stat-label">EPIC Notes</span><strong class="admin-live-stat-val">${Number(winData.noteCopies || 0).toLocaleString()}</strong></div>
        <div class="admin-live-stat"><span class="admin-live-stat-label">Active Days</span><strong class="admin-live-stat-val">${Number(summary.activeDays || 0)}</strong></div>
        <div class="admin-live-stat"><span class="admin-live-stat-label">Current Streak</span><strong class="admin-live-stat-val is-ok">${Number(summary.currentStreak || 0)}d</strong></div>
        <div class="admin-live-stat"><span class="admin-live-stat-label">Best Streak</span><strong class="admin-live-stat-val">${Number(summary.bestStreak || 0)}d</strong></div>
      `;
    }

    const heatmapEl = el('admin-ustats-heatmap');
    if (heatmapEl) {
      const cells = Array.isArray(stats?.heatmap) ? stats.heatmap : [];
      heatmapEl.innerHTML = (cells.length ? cells : Array.from({ length: 30 }, () => ({ level: 0, date: '-', count: 0 }))).map(c => {
        const lvl = Math.max(0, Math.min(4, Number(c.level || 0)));
        const title = c.date && c.date !== '-' ? `${c.date}: ${Number(c.count || 0)} action${Number(c.count || 0) === 1 ? '' : 's'}` : '';
        return `<span class="profile-heat-cell level-${lvl}" role="listitem" title="${escapeHtml(title)}"></span>`;
      }).join('');
    }

    const splitEl = el('admin-ustats-desk-split');
    if (splitEl) {
      const total = Math.max(0, Number(winData.totalUses || 0));
      const chatPct = total > 0 ? Math.round((winData.chatUses / total) * 100) : 0;
      const phonePct = total > 0 ? Math.round((winData.phoneUses / total) * 100) : 0;
      const refPct = total > 0 ? Math.max(0, 100 - chatPct - phonePct) : 0;
      splitEl.innerHTML = `
        <div class="profile-desk-bar" aria-hidden="true">
          <span class="profile-desk-seg is-chat" style="width:${chatPct}%"></span>
          <span class="profile-desk-seg is-phone" style="width:${phonePct}%"></span>
          <span class="profile-desk-seg is-ref" style="width:${refPct}%"></span>
        </div>
        <div class="profile-desk-legend">
          <span><i class="is-chat"></i> Chat: <strong>${winData.chatUses || 0}</strong></span>
          <span><i class="is-phone"></i> Phone: <strong>${winData.phoneUses || 0}</strong></span>
          <span><i class="is-ref"></i> Ref: <strong>${winData.referenceUses || 0}</strong></span>
        </div>`;
    }

    const toolsEl = el('admin-ustats-tools');
    if (toolsEl) {
      const list = Array.isArray(winData.topTools) ? winData.topTools : [];
      if (!list.length) {
        toolsEl.innerHTML = `<div class="admin-empty-state">${state.adminUserStatsLoading ? 'Loading...' : 'No tool actions recorded in this window.'}</div>`;
      } else {
        const maxC = Math.max(1, list[0].count || 1);
        toolsEl.innerHTML = list.map(item => `
          <div class="profile-bar-row">
            <div class="profile-bar-meta"><span>${escapeHtml(getToolLabel(item.toolKey))}</span><strong>${Number(item.count || 0)}</strong></div>
            <div class="profile-bar-track"><span class="profile-bar-fill" style="width:${Math.max(8, Math.round((item.count / maxC) * 100))}%"></span></div>
          </div>`).join('');
      }
    }

    const notationsEl = el('admin-ustats-notations');
    if (notationsEl) {
      const list = Array.isArray(winData.topNotations) ? winData.topNotations : [];
      if (!list.length) {
        notationsEl.innerHTML = `<div class="admin-empty-state">${state.adminUserStatsLoading ? 'Loading...' : 'No EPIC note copies recorded in this window.'}</div>`;
      } else {
        const maxC = Math.max(1, list[0].count || 1);
        notationsEl.innerHTML = list.map(item => `
          <div class="profile-bar-row">
            <div class="profile-bar-meta"><span>${escapeHtml(getNoteTitle(item.noteId))}</span><strong>${Number(item.count || 0)}</strong></div>
            <div class="profile-bar-track"><span class="profile-bar-fill is-note" style="width:${Math.max(8, Math.round((item.count / maxC) * 100))}%"></span></div>
          </div>`).join('');
      }
    }

    const badges = Array.isArray(stats?.badges) ? stats.badges : [];
    const unlockedCount = badges.filter(b => b.unlocked).length;
    if (el('admin-ustats-badges-count')) {
      el('admin-ustats-badges-count').textContent = `${unlockedCount} / ${badges.length || 7} unlocked`;
    }
    const badgesEl = el('admin-ustats-badges');
    if (badgesEl) {
      if (!badges.length) {
        badgesEl.innerHTML = '<div class="admin-empty-state">Badges load with user activity data.</div>';
      } else {
        badgesEl.innerHTML = badges.map(b => `
          <div class="profile-badge-card ${b.unlocked ? 'is-unlocked' : 'is-locked'}">
            <div class="profile-badge-top">
              <strong>${escapeHtml(b.title)}</strong>
              <span class="profile-badge-state">${b.unlocked ? 'Unlocked' : escapeHtml(b.progressText || 'Locked')}</span>
            </div>
            <p>${escapeHtml(b.description)}</p>
          </div>`).join('');
      }
    }
  }

  function closeAdminUserStatsModal() {
    state.adminUserStatsLoading = false;
    state.adminUserStatsError = '';
    if (el('admin-user-stats-modal')) el('admin-user-stats-modal').hidden = true;
  }

  async function openAdminUserStatsModal(userId) {
    if (!userId || !isAdmin() || typeof globalThis.fetch !== 'function') return null;
    const modal = el('admin-user-stats-modal');
    const cachedUser = (state.adminData?.users || []).find(u => u.id === userId) || {};

    state.adminUserStatsWindow = 'all';
    state.adminUserStatsLoading = true;
    state.adminUserStatsError = '';
    state.adminUserStats = {
      profile: {
        id: userId,
        displayName: cachedUser.displayName || 'Loading...',
        email: cachedUser.email || '',
        avatarKey: cachedUser.avatarKey || null,
        createdAt: cachedUser.createdAt || null,
        lastSignInAt: cachedUser.lastSignInAt || null,
      },
      summary: { activeDays: 0, currentStreak: 0, bestStreak: 0, totalAllTimeUses: 0, memberSince: cachedUser.createdAt || null },
      windows: {},
      heatmap: [],
      playstyle: null,
      badges: [],
    };
    if (modal) modal.hidden = false;
    renderAdminUserStatsModal();
    el('admin-ustats-close')?.focus?.();

    try {
      const res = await requestJson(`/api/admin?view=user-stats&userId=${encodeURIComponent(userId)}`, {
        method: 'GET',
        cache: 'no-store',
      });
      const data = res.data;
      if (!res.ok || !data?.ok) {
        state.adminUserStatsError = data.error || 'Could not load user statistics.';
        return null;
      }
      state.adminUserStats = data;
      return data;
    } catch {
      state.adminUserStatsError = 'Network error loading user statistics.';
      return null;
    } finally {
      state.adminUserStatsLoading = false;
      renderAdminUserStatsModal();
    }
  }

  let fallbackSessionStartedAt = null;

  function ensureSessionStartedAt({ reset = false } = {}) {
    const now = Date.now();
    if (reset) {
      fallbackSessionStartedAt = now;
      writeSessionValue(SESSION_STARTED_STORAGE_KEY, String(now));
      return now;
    }
    const stored = Number(readSessionValue(SESSION_STARTED_STORAGE_KEY));
    if (Number.isFinite(stored) && stored > 0 && stored <= now) {
      fallbackSessionStartedAt = stored;
      return stored;
    }
    if (!fallbackSessionStartedAt) fallbackSessionStartedAt = now;
    writeSessionValue(SESSION_STARTED_STORAGE_KEY, String(fallbackSessionStartedAt));
    return fallbackSessionStartedAt;
  }

  function clearSessionStartedAt() {
    fallbackSessionStartedAt = null;
    removeSessionValue(SESSION_STARTED_STORAGE_KEY);
    removeSessionValue(WELCOME_SHOWN_STORAGE_KEY);
  }

  function formatSessionDuration(ms) {
    const sec = Math.max(0, Math.floor(Number(ms || 0) / 1000));
    if (sec < 60) return `${sec}s`;
    const mins = Math.floor(sec / 60);
    if (mins < 60) return `${mins}m ${sec % 60}s`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }

  function formatMemberTenure(iso) {
    if (!iso) return '-';
    const ts = new Date(iso).getTime();
    if (!Number.isFinite(ts)) return '-';
    const dateStr = new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const diffDays = Math.max(0, Math.floor((Date.now() - ts) / 86400000));
    if (diffDays === 0) return `${dateStr} (Today)`;
    if (diffDays === 1) return `${dateStr} (1 day)`;
    if (diffDays < 30) return `${dateStr} (${diffDays} days)`;
    const months = Math.floor(diffDays / 30);
    return `${dateStr} (${months} mo)`;
  }

  function readDailyGoal() {
    try {
      const raw = Number(globalThis.localStorage?.getItem(DAILY_GOAL_STORAGE_KEY));
      if (Number.isFinite(raw) && raw >= 5 && raw <= 500) return Math.round(raw);
    } catch { }
    return 25;
  }

  function saveDailyGoal(value) {
    const num = Math.max(5, Math.min(500, Math.round(Number(value) || 25)));
    try {
      globalThis.localStorage?.setItem(DAILY_GOAL_STORAGE_KEY, String(num));
    } catch { }
    return num;
  }

  const WELCOME_NOTES = Object.freeze([
    'Your desk, favorites, and scripts are warmed up for the shift!',
    'Hope today brings smooth calls, quick chats, and easy PIFs!',
    'Good to see you back. Ready to unlock another badge today?',
    'Everything is ready to go. Have a calm and productive shift!',
  ]);

  function hideWelcomeBackToast() {
    if (state.welcomeToastTimerId) {
      clearTimeout(state.welcomeToastTimerId);
      state.welcomeToastTimerId = null;
    }
    const toast = el('welcome-back-toast');
    if (toast) {
      toast.classList?.remove?.('is-visible');
      toast.hidden = true;
    }
  }

  function getWorkspaceGreeting(user) {
    const firstName = String(user?.displayName || '').trim().split(/\s+/)[0];
    return firstName && !firstName.includes('@') ? `Welcome, ${firstName}` : 'Welcome';
  }

  function showWelcomeBackToast(user, { force = false, silent = false } = {}) {
    const targetUser = user || state.user;
    if (!targetUser || (!isAuthenticated() && !force)) return;
    if (!force && readSessionValue(WELCOME_SHOWN_STORAGE_KEY) === '1') return;
    writeSessionValue(WELCOME_SHOWN_STORAGE_KEY, '1');
    if (silent) {
      hideWelcomeBackToast();
      return;
    }

    const toast = el('welcome-back-toast');
    if (!toast) return;

    const hour = new Date().getHours();
    const salutation = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const rawName = String(targetUser.nickname || targetUser.displayName || targetUser.email?.split('@')[0] || 'there').trim();
    const firstName = (rawName.split(/\s+/)[0] || 'there').slice(0, 32);
    const noteIdx = (new Date().getDate() + firstName.length) % WELCOME_NOTES.length;

    const avatarEl = el('welcome-back-avatar');
    if (avatarEl) {
      applyAvatarToElement(avatarEl, targetUser.avatarKey, getInitials(targetUser.displayName, targetUser.email));
    }
    if (el('welcome-back-title')) {
      el('welcome-back-title').textContent = `${salutation}, ${firstName}! Welcome back`;
    }
    if (el('welcome-back-sub')) {
      el('welcome-back-sub').textContent = WELCOME_NOTES[noteIdx];
    }

    toast.hidden = false;
    toast.classList?.add?.('is-visible');

    if (state.welcomeToastTimerId) {
      clearTimeout(state.welcomeToastTimerId);
      state.welcomeToastTimerId = null;
    }
    if (typeof setTimeout === 'function') {
      const timer = setTimeout(() => {
        state.welcomeToastTimerId = null;
        hideWelcomeBackToast();
      }, 7000);
      timer?.unref?.();
      state.welcomeToastTimerId = timer;
    }
  }

  const PROFILE_SCRIPT_LABELS = Object.freeze({
    'payoff-pif': 'Payoff Script / PIF Quote + Pending',
    'pending-pif': 'Pending Payment + Pay in Full',
    'loan-transfers': 'Loan Transfers',
    'loan-originations': 'Loan Originations',
    rescind: 'Rescind Payment Disclosure',
    'top-up': "Top Up's",
    'follow-up': 'Follow Up Times / Numbers',
    'skip-payment': 'Skip Payment',
    'take-payment': 'Take a Payment',
    'reschedule-payment': 'Reschedule Payment',
    'ach-reinstatement': 'ACH Reinstatement Disclosure',
  });

  function getSavedFavoriteNoteIds() {
    const routerPins = globalThis.JPWorkspaceRouter?.getPinnedNoteIds?.();
    if (Array.isArray(routerPins) && routerPins.length) return routerPins;
    const prefPins = state.user?.workspacePrefs?.pinnedNoteIds;
    if (Array.isArray(prefPins) && prefPins.length) return prefPins;
    try {
      const parsed = JSON.parse(globalThis.localStorage?.getItem('jp-workspace.notes-pins.v1') || '[]');
      if (Array.isArray(parsed)) return parsed;
    } catch { }
    return [];
  }

  function getSavedChatScriptOrder() {
    const orderedObjs = globalThis.JPWorkspaceRouter?.getOrderedChatScripts?.();
    if (Array.isArray(orderedObjs) && orderedObjs.length) return orderedObjs.map(o => o.id);
    const prefOrder = state.user?.workspacePrefs?.chatScriptOrder;
    if (Array.isArray(prefOrder) && prefOrder.length) return prefOrder;
    try {
      const parsed = JSON.parse(globalThis.localStorage?.getItem('jp-workspace.chat-script-order.v1') || '[]');
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch { }
    return Object.keys(PROFILE_SCRIPT_LABELS);
  }

  function setProfileTimeframe(win) {
    const next = ['today', '7d', '30d', 'all'].includes(win) ? win : 'all';
    state.profileWindow = next;
    renderProfileView();
  }

  function updateProfileSessionTimerText() {
    const timerEl = el('profile-session-timer');
    if (!timerEl) return;
    const started = ensureSessionStartedAt();
    timerEl.textContent = formatSessionDuration(Date.now() - started);
  }

  function startProfileSessionTimer() {
    updateProfileSessionTimerText();
    if (state.profileTimerId || typeof setInterval !== 'function') return;
    const t = setInterval(() => {
      const activeSection = globalThis.JPWorkspaceRouter?.getCurrentSection?.() || '';
      if (activeSection !== 'profile' || !isAuthenticated()) {
        stopProfileSessionTimer();
        return;
      }
      updateProfileSessionTimerText();
    }, 1000);
    t?.unref?.();
    state.profileTimerId = t;
  }

  function stopProfileSessionTimer() {
    if (state.profileTimerId) {
      clearInterval(state.profileTimerId);
      state.profileTimerId = null;
    }
  }

  function renderProfileView() {
    const stats = state.profileStats;
    const profile = stats?.profile || state.user || state.sessionHint || {};
    const summary = stats?.summary || {};
    const winKey = state.profileWindow || 'all';
    const winData = stats?.windows?.[winKey] || stats?.windows?.all || {
      totalUses: 0,
      noteCopies: 0,
      chatUses: 0,
      phoneUses: 0,
      referenceUses: 0,
      topTools: [],
      topNotations: [],
    };

    const displayName = getPublicDisplayName(profile);
    const heroAvatarEl = el('profile-hero-avatar');
    if (heroAvatarEl) {
      applyAvatarToElement(heroAvatarEl, profile.avatarKey, getInitials(displayName, isSyntheticEmail(profile.email) ? '' : profile.email));
    }
    if (el('profile-hero-name')) el('profile-hero-name').textContent = displayName;
    const roleEl = el('profile-hero-role');
    if (roleEl) {
      const isAdminRole = profile.role === 'admin';
      roleEl.textContent = isAdminRole ? 'Admin' : 'Agent';
      roleEl.classList?.toggle?.('is-admin', isAdminRole);
    }
    const agentTypeEl = el('profile-hero-agent-type');
    if (agentTypeEl) {
      const aType = String(profile.agentType || '').trim().toLowerCase();
      const aLabel = formatAgentTypeLabel(aType);
      if (aLabel) {
        agentTypeEl.textContent = aLabel;
        if (agentTypeEl.dataset) agentTypeEl.dataset.agentType = aType;
        agentTypeEl.setAttribute?.('data-agent-type', aType);
        agentTypeEl.hidden = false;
      } else {
        agentTypeEl.textContent = '';
        agentTypeEl.hidden = true;
      }
    }

    const localDrill = globalThis.JPAgentDrill?.getStats?.() || null;
    const apiDrill = stats?.drillStats || state.user?.workspacePrefs?.drillStats || null;
    const ownDrillStats = (localDrill && localDrill.updatedAt && (!apiDrill?.updatedAt || localDrill.updatedAt >= apiDrill.updatedAt))
      ? localDrill
      : (apiDrill || localDrill);
    renderProfileDrillFlex(el('profile-drill-flex'), ownDrillStats);

    if (el('profile-playstyle-title')) {
      el('profile-playstyle-title').textContent = stats?.playstyle?.title || (state.profileLoading ? 'Calculating...' : 'Fresh Starter');
    }
    if (el('profile-playstyle-sub')) {
      el('profile-playstyle-sub').textContent = stats?.playstyle?.subtitle || 'Your workspace insights appear automatically as you work.';
    }

    if (el('profile-member-since')) {
      el('profile-member-since').textContent = formatMemberTenure(summary.memberSince || profile.createdAt);
    }
    if (el('profile-active-days')) {
      el('profile-active-days').textContent = String(summary.activeDays ?? 0);
    }
    if (el('profile-current-streak')) {
      el('profile-current-streak').textContent = `${summary.currentStreak ?? 0}d`;
    }
    if (el('profile-best-streak')) {
      el('profile-best-streak').textContent = `${summary.bestStreak ?? 0}d`;
    }

    const nick = String(profile.nickname || '').trim();
    const nickInput = el('profile-nickname-input');
    if (nickInput && typeof document !== 'undefined' && document.activeElement !== nickInput) {
      nickInput.value = nick;
    }
    const nickClearBtn = el('profile-nickname-clear-btn');
    if (nickClearBtn) {
      nickClearBtn.hidden = !nick;
    }

    const tabsWrap = el('profile-timeframe-tabs');
    if (tabsWrap && typeof tabsWrap.querySelectorAll === 'function') {
      tabsWrap.querySelectorAll('[data-profile-window]').forEach(btn => {
        const active = btn.dataset?.profileWindow === winKey;
        btn.classList?.toggle?.('active', active);
        btn.setAttribute?.('aria-selected', active ? 'true' : 'false');
      });
    }

    const todayUses = stats?.windows?.today?.totalUses ?? 0;
    const dailyGoal = readDailyGoal();
    const goalInput = el('profile-daily-goal-input');
    if (goalInput && String(goalInput.value) !== String(dailyGoal)) {
      goalInput.value = String(dailyGoal);
    }
    if (el('profile-today-actions')) {
      el('profile-today-actions').textContent = String(todayUses);
    }
    updateProfileSessionTimerText();

    const pct = Math.min(100, Math.round((todayUses / dailyGoal) * 100));
    const circumference = 263.89;
    const dashOffset = (circumference * (1 - Math.min(1, todayUses / dailyGoal))).toFixed(2);
    const ringFill = el('profile-goal-ring-fill');
    if (ringFill) {
      if (ringFill.style) ringFill.style.strokeDashoffset = dashOffset;
      ringFill.setAttribute?.('stroke-dashoffset', dashOffset);
    }
    if (el('profile-goal-pct')) {
      el('profile-goal-pct').textContent = `${pct}%`;
    }

    const heatmapEl = el('profile-heatmap-grid');
    if (heatmapEl) {
      const cells = Array.isArray(stats?.heatmap) ? stats.heatmap : [];
      if (!cells.length) {
        heatmapEl.innerHTML = Array.from({ length: 30 }, () => '<span class="profile-heat-cell level-0" role="listitem"></span>').join('');
      } else {
        heatmapEl.innerHTML = cells.map(c => {
          const lvl = Math.max(0, Math.min(4, Number(c.level || 0)));
          const label = `${c.date}: ${Number(c.count || 0)} action${Number(c.count || 0) === 1 ? '' : 's'}`;
          return `<span class="profile-heat-cell level-${lvl}" role="listitem" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}"></span>`;
        }).join('');
      }
    }
    if (el('profile-heatmap-summary')) {
      const count30 = stats?.windows?.['30d']?.totalUses ?? 0;
      el('profile-heatmap-summary').textContent = `${count30} actions over the past 30 days (${summary.activeDays ?? 0} total active days).`;
    }

    const deskSplitEl = el('profile-desk-split');
    if (deskSplitEl) {
      const total = Math.max(0, Number(winData.totalUses || 0));
      const chatPct = total > 0 ? Math.round((winData.chatUses / total) * 100) : 0;
      const phonePct = total > 0 ? Math.round((winData.phoneUses / total) * 100) : 0;
      const refPct = total > 0 ? Math.max(0, 100 - chatPct - phonePct) : 0;
      deskSplitEl.innerHTML = `
        <div class="profile-desk-bar" aria-hidden="true">
          <span class="profile-desk-seg is-chat" style="width:${chatPct}%"></span>
          <span class="profile-desk-seg is-phone" style="width:${phonePct}%"></span>
          <span class="profile-desk-seg is-ref" style="width:${refPct}%"></span>
        </div>
        <div class="profile-desk-legend">
          <span><i class="is-chat"></i> Chat Desk: <strong>${winData.chatUses || 0}</strong></span>
          <span><i class="is-phone"></i> Phone Desk: <strong>${winData.phoneUses || 0}</strong></span>
          <span><i class="is-ref"></i> Reference: <strong>${winData.referenceUses || 0}</strong></span>
        </div>`;
    }

    const toolsEl = el('profile-top-tools');
    if (toolsEl) {
      const toolsList = Array.isArray(winData.topTools) ? winData.topTools : [];
      if (!toolsList.length) {
        toolsEl.innerHTML = `<div class="admin-empty-state">${state.profileLoading ? 'Loading your tool activity...' : 'No tool actions recorded in this window yet.'}</div>`;
      } else {
        const maxCount = Math.max(1, toolsList[0].count || 1);
        toolsEl.innerHTML = toolsList.map(item => {
          const pctW = Math.max(8, Math.round((item.count / maxCount) * 100));
          return `
            <div class="profile-bar-row">
              <div class="profile-bar-meta">
                <span>${escapeHtml(getToolLabel(item.toolKey))}</span>
                <strong>${Number(item.count || 0)}</strong>
              </div>
              <div class="profile-bar-track"><span class="profile-bar-fill" style="width:${pctW}%"></span></div>
            </div>`;
        }).join('');
      }
    }

    const notationsEl = el('profile-top-notations');
    if (notationsEl) {
      const notesList = Array.isArray(winData.topNotations) ? winData.topNotations : [];
      if (!notesList.length) {
        notationsEl.innerHTML = `<div class="admin-empty-state">${state.profileLoading ? 'Loading your notations...' : 'Copy an EPIC notation on Phone Desk to see your top templates here.'}</div>`;
      } else {
        const maxCount = Math.max(1, notesList[0].count || 1);
        notationsEl.innerHTML = notesList.map(item => {
          const pctW = Math.max(8, Math.round((item.count / maxCount) * 100));
          return `
            <div class="profile-bar-row">
              <div class="profile-bar-meta">
                <span>${escapeHtml(getNoteTitle(item.noteId))}</span>
                <strong>${Number(item.count || 0)}</strong>
              </div>
              <div class="profile-bar-track"><span class="profile-bar-fill is-note" style="width:${pctW}%"></span></div>
            </div>`;
        }).join('');
      }
    }

    const favNotesEl = el('profile-fav-notes');
    if (favNotesEl) {
      const favNotes = getSavedFavoriteNoteIds();
      if (!favNotes.length) {
        favNotesEl.innerHTML = '<span class="profile-fav-empty">Star any EPIC template on Phone Desk to pin it here.</span>';
      } else {
        favNotesEl.innerHTML = favNotes.slice(0, 8).map(noteId => (
          `<button class="profile-fav-chip" type="button" data-profile-jump-note="${escapeHtml(noteId)}">${escapeHtml(getNoteTitle(noteId))}</button>`
        )).join('');
      }
    }

    const favScriptsEl = el('profile-fav-scripts');
    if (favScriptsEl) {
      const scriptIds = getSavedChatScriptOrder().slice(0, 5);
      favScriptsEl.innerHTML = scriptIds.map((id, idx) => {
        const label = PROFILE_SCRIPT_LABELS[id] || id;
        return `<button class="profile-fav-chip" type="button" data-profile-jump-script="${escapeHtml(id)}"><span class="profile-chip-kbd">Alt+${idx + 1}</span> ${escapeHtml(label)}</button>`;
      }).join('');
    }

    const badgesEl = el('profile-badges-grid');
    const badgesCountEl = el('profile-badges-count');
    const badges = Array.isArray(stats?.badges) ? stats.badges : [];
    const unlockedCount = badges.filter(b => b.unlocked).length;
    if (badgesCountEl) {
      badgesCountEl.textContent = `${unlockedCount} / ${badges.length || 7} unlocked`;
    }
    if (badgesEl) {
      const drillCardsHtml = renderUnlockedDrillBadgeCards(ownDrillStats, 'profile-badge-card');
      if (!badges.length && !drillCardsHtml) {
        badgesEl.innerHTML = '<div class="admin-empty-state">Milestone badges appear once stats finish loading.</div>';
      } else {
        badgesEl.innerHTML = badges.map(b => `
          <div class="profile-badge-card ${b.unlocked ? 'is-unlocked' : 'is-locked'}">
            <div class="profile-badge-top">
              <strong>${escapeHtml(b.title)}</strong>
              <span class="profile-badge-state">${b.unlocked ? 'Unlocked' : escapeHtml(b.progressText || 'Locked')}</span>
            </div>
            <p>${escapeHtml(b.description)}</p>
          </div>`).join('') + drillCardsHtml;
      }
    }
  }

  const DRILL_BADGE_META = Object.freeze({
    'first-spark': Object.freeze({
      id: 'first-spark',
      title: 'First Spark',
      rarity: 'Starter',
      requirement: 'Complete your first Warmup Drill run',
      icon: 'assets/badges/first-spark.png',
    }),
    'sprint-ace': Object.freeze({
      id: 'sprint-ace',
      title: 'Sprint Ace',
      rarity: 'Rare',
      requirement: 'Score 80+ points in a 60s Sprint',
      icon: 'assets/badges/sprint-ace.png',
    }),
    'hot-streak': Object.freeze({
      id: 'hot-streak',
      title: 'Hot Streak',
      rarity: 'Rare',
      requirement: 'Hit a 5x answer streak in one run',
      icon: 'assets/badges/hot-streak.png',
    }),
    'flawless-run': Object.freeze({
      id: 'flawless-run',
      title: 'Flawless Run',
      rarity: 'Epic',
      requirement: '100% accuracy across 5+ questions',
      icon: 'assets/badges/flawless-run.png',
    }),
    'policy-pro': Object.freeze({
      id: 'policy-pro',
      title: 'Policy Pro',
      rarity: 'Epic',
      requirement: 'Score 60+ in Customer Scenarios or 5 scenario hits',
      icon: 'assets/badges/policy-pro.png',
    }),
    'state-navigator': Object.freeze({
      id: 'state-navigator',
      title: 'State Navigator',
      rarity: 'Rare',
      requirement: 'Nail 5+ States & Time questions in one run',
      icon: 'assets/badges/state-navigator.png',
    }),
    'address-whisperer': Object.freeze({
      id: 'address-whisperer',
      title: 'Address Ace',
      rarity: 'Rare',
      requirement: 'Nail 5+ US Address abbreviations in one run',
      icon: 'assets/badges/address-whisperer.png',
    }),
    'century-club': Object.freeze({
      id: 'century-club',
      title: 'Century Legend',
      rarity: 'Legendary',
      requirement: 'Reach 150+ best score or 50+ lifetime correct answers',
      icon: 'assets/badges/century-club.png',
    }),
  });

  function resolveFlexDrillBadgeIds(drillStats) {
    if (!drillStats || typeof drillStats !== 'object') return [];
    const unlocked = Array.isArray(drillStats.badges)
      ? drillStats.badges.filter(id => Boolean(DRILL_BADGE_META[id]))
      : [];
    const unlockedSet = new Set(unlocked);
    const equipped = Array.isArray(drillStats.equippedBadges)
      ? drillStats.equippedBadges.filter(id => unlockedSet.has(id))
      : [];
    return (equipped.length ? equipped : unlocked).slice(0, 3);
  }

  function renderProfileDrillFlex(containerEl, drillStats) {
    if (!containerEl) return;
    const ids = resolveFlexDrillBadgeIds(drillStats);
    if (!ids.length) {
      containerEl.innerHTML = '';
      containerEl.hidden = true;
      return;
    }
    const bestScore = Math.max(0, Math.floor(Number(drillStats?.bestScore || 0)));
    const scoreHint = bestScore > 0 ? ` | Warmup Best: ${bestScore} pts` : '';
    containerEl.innerHTML = ids.map(id => {
      const b = DRILL_BADGE_META[id];
      const tip = `${b.title} (${b.rarity}) - ${b.requirement}${scoreHint}`;
      return `<span class="profile-drill-flex-item is-${escapeHtml(b.rarity.toLowerCase())}" title="${escapeHtml(tip)}" aria-label="${escapeHtml(b.title)}"><img src="${escapeHtml(b.icon)}" alt="${escapeHtml(b.title)}" width="28" height="28" loading="lazy"></span>`;
    }).join('');
    containerEl.hidden = false;
  }

  function renderUnlockedDrillBadgeCards(drillStats, cardClass = 'profile-badge-card') {
    if (!drillStats || typeof drillStats !== 'object') return '';
    const unlocked = Array.isArray(drillStats.badges)
      ? drillStats.badges.filter(id => Boolean(DRILL_BADGE_META[id]))
      : [];
    if (!unlocked.length) return '';
    const equippedSet = new Set(Array.isArray(drillStats.equippedBadges) ? drillStats.equippedBadges : []);
    return unlocked.map(id => {
      const b = DRILL_BADGE_META[id];
      const isFlexed = equippedSet.has(id);
      const stateLabel = isFlexed ? 'Flexed' : b.rarity;
      if (cardClass === 'profile-badge-tile') {
        return `
          <div class="profile-badge-tile is-unlocked is-drill-badge">
            <div class="profile-drill-badge-row">
              <img class="profile-drill-badge-art" src="${escapeHtml(b.icon)}" alt="${escapeHtml(b.title)}" width="40" height="40" loading="lazy">
              <div class="profile-drill-badge-copy">
                <div class="profile-badge-head">
                  <strong>${escapeHtml(b.title)}</strong>
                  <span class="profile-badge-state">${escapeHtml(stateLabel)}</span>
                </div>
                <p>${escapeHtml(b.requirement)}</p>
              </div>
            </div>
          </div>`;
      }
      return `
        <div class="profile-badge-card is-unlocked is-drill-badge">
          <div class="profile-drill-badge-row">
            <img class="profile-drill-badge-art" src="${escapeHtml(b.icon)}" alt="${escapeHtml(b.title)}" width="40" height="40" loading="lazy">
            <div class="profile-drill-badge-copy">
              <div class="profile-badge-top">
                <strong>${escapeHtml(b.title)}</strong>
                <span class="profile-badge-state">${escapeHtml(stateLabel)}</span>
              </div>
              <p>${escapeHtml(b.requirement)}</p>
            </div>
          </div>
        </div>`;
    }).join('');
  }

  function setMemberProfileUserId(userId) {
    const nextId = userId ? String(userId).trim() : null;
    if (nextId === state.memberProfileUserId) return;
    state.memberProfileUserId = nextId;
    state.memberProfileRequest += 1;
    state.memberProfileStats = null;
    state.memberProfileLoading = false;
    state.memberProfileError = '';
    renderMemberProfileIdentity();
  }

  function renderMemberProfileIdentity(identity) {
    const panel = el('member-agent-identity');
    if (!panel) return;
    const values = {
      'full-name': identity?.displayName,
      email: identity?.email,
      role: identity?.role === 'admin' ? 'Admin' : identity?.role === 'agent' ? 'Agent' : identity?.role,
      'agent-type': formatAgentTypeLabel(identity?.agentType),
    };
    let hasValue = false;
    for (const [key, value] of Object.entries(values)) {
      const cell = el('member-identity-' + key);
      if (!cell) continue;
      cell.textContent = value || '';
      if (cell.parentElement) cell.parentElement.hidden = !value;
      hasValue ||= Boolean(value);
    }
    panel.hidden = !hasValue;
  }

  function setMemberProfileTimeframe(win) {
    if (!['today', '7d', '30d', 'all'].includes(win)) return;
    state.memberProfileWindow = win;
    renderMemberProfileView();
  }

  function renderMemberProfileView() {
    const viewEl = el('memberprofileview');
    if (!viewEl) return;

    const stats = state.memberProfileStats;
    const profile = stats?.profile || {
      displayName: state.memberProfileLoading ? 'Loading...' : 'Workspace Member',
      publicName: state.memberProfileLoading ? 'Loading...' : 'Workspace Member',
      role: 'agent',
      agentType: null,
      avatarKey: null,
      createdAt: null,
    };
    const summary = stats?.summary || {};
    const winKey = state.memberProfileWindow || 'all';
    const winData = stats?.windows?.[winKey] || stats?.windows?.all || {
      totalUses: 0,
      noteCopies: 0,
      chatUses: 0,
      phoneUses: 0,
      referenceUses: 0,
      topTools: [],
      topNotations: [],
    };

    const errEl = el('member-profile-error');
    if (errEl) {
      errEl.textContent = state.memberProfileError || '';
      errEl.hidden = !state.memberProfileError;
    }

    const displayName = getPublicDisplayName(profile);
    const heroAvatarEl = el('member-hero-avatar');
    if (heroAvatarEl) {
      applyAvatarToElement(heroAvatarEl, profile.avatarKey, getInitials(displayName, ''));
    }
    if (el('member-hero-name')) el('member-hero-name').textContent = displayName;
    renderMemberProfileIdentity(isAdmin() && !state.memberProfileLoading && !state.memberProfileError ? stats?.adminIdentity : null);
    const roleEl = el('member-hero-role');
    if (roleEl) {
      const isAdminRole = profile.role === 'admin';
      roleEl.textContent = isAdminRole ? 'Admin' : 'Agent';
      roleEl.classList?.toggle?.('is-admin', isAdminRole);
    }
    const agentTypeEl = el('member-hero-agent-type');
    if (agentTypeEl) {
      const aType = String(profile.agentType || '').trim().toLowerCase();
      const aLabel = formatAgentTypeLabel(aType);
      if (aLabel) {
        agentTypeEl.textContent = aLabel;
        if (agentTypeEl.dataset) agentTypeEl.dataset.agentType = aType;
        agentTypeEl.setAttribute?.('data-agent-type', aType);
        agentTypeEl.hidden = false;
      } else {
        agentTypeEl.textContent = '';
        agentTypeEl.hidden = true;
      }
    }

    const memberDrillStats = stats?.drillStats || null;
    renderProfileDrillFlex(el('member-drill-flex'), memberDrillStats);

    if (el('member-playstyle-title')) {
      el('member-playstyle-title').textContent = stats?.playstyle?.title || (state.memberProfileLoading ? 'Calculating...' : 'Fresh Starter');
    }
    if (el('member-playstyle-sub')) {
      el('member-playstyle-sub').textContent = stats?.playstyle?.subtitle || 'Workspace highlights appear automatically as they work.';
    }
    if (el('member-member-since')) el('member-member-since').textContent = formatMemberTenure(summary.memberSince || profile.createdAt);
    if (el('member-active-days')) el('member-active-days').textContent = String(summary.activeDays ?? 0);
    if (el('member-current-streak')) el('member-current-streak').textContent = `${summary.currentStreak ?? 0}d`;
    if (el('member-best-streak')) el('member-best-streak').textContent = `${summary.bestStreak ?? 0}d`;

    const tabsWrap = el('member-timeframe-tabs');
    if (tabsWrap && typeof tabsWrap.querySelectorAll === 'function') {
      tabsWrap.querySelectorAll('[data-member-window]').forEach(btn => {
        const active = btn.dataset?.memberWindow === winKey;
        btn.classList?.toggle?.('active', active);
        btn.setAttribute?.('aria-selected', active ? 'true' : 'false');
      });
    }

    const heatmapEl = el('member-heatmap-grid');
    if (heatmapEl) {
      const cells = Array.isArray(stats?.heatmap) ? stats.heatmap : [];
      if (!cells.length) {
        heatmapEl.innerHTML = '<div class="admin-empty-state">No recent activity recorded yet.</div>';
      } else {
        const maxCount = Math.max(1, ...cells.map(c => Number(c.count || 0)));
        const activeDays30 = cells.filter(c => Number(c.count || 0) > 0).length;
        const total30 = cells.reduce((acc, c) => acc + Number(c.count || 0), 0);
        if (el('member-heatmap-summary')) {
          el('member-heatmap-summary').textContent = `${total30.toLocaleString()} actions across ${activeDays30} active day${activeDays30 === 1 ? '' : 's'} in the past 30 days.`;
        }
        heatmapEl.innerHTML = cells.map(c => {
          const count = Number(c.count || 0);
          const ratio = count / maxCount;
          const level = count === 0 ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
          const tip = `${c.date}: ${count} action${count === 1 ? '' : 's'}`;
          return `<span class="profile-heat-cell level-${level}" role="listitem" title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}"></span>`;
        }).join('');
      }
    }

    const deskSplitEl = el('member-desk-split');
    if (deskSplitEl) {
      const total = Math.max(1, Number(winData.totalUses || 0));
      const chatPct = Math.round(((winData.chatUses || 0) / total) * 100);
      const phonePct = Math.round(((winData.phoneUses || 0) / total) * 100);
      const refPct = Math.max(0, 100 - chatPct - phonePct);
      deskSplitEl.innerHTML = `
        <div class="profile-desk-pill"><span>Chat Desk</span><strong>${Number(winData.chatUses || 0).toLocaleString()}</strong><small>${winData.totalUses ? chatPct : 0}%</small></div>
        <div class="profile-desk-pill"><span>Phone Desk</span><strong>${Number(winData.phoneUses || 0).toLocaleString()}</strong><small>${winData.totalUses ? phonePct : 0}%</small></div>
        <div class="profile-desk-pill"><span>References</span><strong>${Number(winData.referenceUses || 0).toLocaleString()}</strong><small>${winData.totalUses ? refPct : 0}%</small></div>
      `;
    }

    const toolsEl = el('member-top-tools');
    if (toolsEl) {
      const tools = Array.isArray(winData.topTools) ? winData.topTools : [];
      if (el('member-tools-summary')) {
        el('member-tools-summary').textContent = winData.totalUses
          ? `${Number(winData.totalUses).toLocaleString()} total actions in this window.`
          : 'No tool uses recorded in this window yet.';
      }
      if (!tools.length) {
        toolsEl.innerHTML = '<div class="admin-empty-state">No tool uses recorded in this window yet.</div>';
      } else {
        const maxTool = Math.max(1, tools[0].count || 1);
        toolsEl.innerHTML = tools.map(t => {
          const pctW = Math.max(6, Math.round((t.count / maxTool) * 100));
          return `
            <div class="profile-bar-row">
              <div class="profile-bar-meta">
                <span class="profile-bar-label">${escapeHtml(getToolLabel(t.toolKey))}</span>
                <span class="profile-bar-val">${Number(t.count).toLocaleString()}</span>
              </div>
              <div class="profile-bar-track"><span class="profile-bar-fill" style="width:${pctW}%"></span></div>
            </div>`;
        }).join('');
      }
    }

    const notesEl = el('member-top-notations');
    if (notesEl) {
      const notes = Array.isArray(winData.topNotations) ? winData.topNotations : [];
      if (el('member-notations-summary')) {
        el('member-notations-summary').textContent = winData.noteCopies
          ? `${Number(winData.noteCopies).toLocaleString()} EPIC note copies in this window.`
          : 'No EPIC notation copies recorded in this window yet.';
      }
      if (!notes.length) {
        notesEl.innerHTML = '<div class="admin-empty-state">No notation copies recorded in this window yet.</div>';
      } else {
        const maxNote = Math.max(1, notes[0].count || 1);
        notesEl.innerHTML = notes.map(n => {
          const pctW = Math.max(6, Math.round((n.count / maxNote) * 100));
          return `
            <div class="profile-bar-row">
              <div class="profile-bar-meta">
                <span class="profile-bar-label">${escapeHtml(getNoteTitle(n.noteId))}</span>
                <span class="profile-bar-val">${Number(n.count).toLocaleString()}</span>
              </div>
              <div class="profile-bar-track"><span class="profile-bar-fill is-secondary" style="width:${pctW}%"></span></div>
            </div>`;
        }).join('');
      }
    }

    const badgesEl = el('member-badges-grid');
    if (badgesEl) {
      const badges = Array.isArray(stats?.badges) ? stats.badges : [];
      const unlockedCount = badges.filter(b => b.unlocked).length;
      const memberDrillCardsHtml = renderUnlockedDrillBadgeCards(memberDrillStats, 'profile-badge-tile');
      if (el('member-badges-count')) {
        el('member-badges-count').textContent = `${unlockedCount} / ${badges.length || 7} unlocked`;
      }
      if (!badges.length && !memberDrillCardsHtml) {
        badgesEl.innerHTML = '<div class="admin-empty-state">Loading milestone badges...</div>';
      } else {
        badgesEl.innerHTML = badges.map(b => `
          <div class="profile-badge-tile ${b.unlocked ? 'is-unlocked' : 'is-locked'}">
            <div class="profile-badge-head">
              <strong>${escapeHtml(b.title)}</strong>
              <span class="profile-badge-state">${b.unlocked ? 'Unlocked' : 'Locked'}</span>
            </div>
            <p>${escapeHtml(b.description)}</p>
            <span class="profile-badge-progress">${escapeHtml(b.progressText || '')}</span>
          </div>`).join('') + memberDrillCardsHtml;
      }
    }
  }

  async function loadMemberProfileStats({ silent = false } = {}) {
    if (!isAuthenticated() || typeof globalThis.fetch !== 'function') return null;
    const targetId = state.memberProfileUserId;
    if (!targetId) return null;

    const viewerId = state.user.id;
    const request = ++state.memberProfileRequest;
    const isCurrent = () => request === state.memberProfileRequest && isAuthenticated() && state.user.id === viewerId;
    state.memberProfileLoading = true;
    state.memberProfileError = '';
    delete state.memberProfileStats?.adminIdentity;
    if (silent) renderMemberProfileIdentity();
    else renderMemberProfileView();
    try {
      const res = await requestJson('/api/auth?view=profile-stats&userId=' + encodeURIComponent(targetId), {
        method: 'GET',
        cache: 'no-store',
      });
      if (!isCurrent()) return null;
      const data = res.data;
      if (res.ok && data?.ok) {
        if (!isAdmin()) delete data.adminIdentity;
        state.memberProfileStats = data;
      } else {
        state.memberProfileError = data?.error || 'Unable to load this teammate profile right now.';
      }
      return state.memberProfileStats;
    } catch {
      if (!isCurrent()) return null;
      state.memberProfileError = 'Network error while loading teammate profile.';
      return state.memberProfileStats;
    } finally {
      if (isCurrent()) {
        state.memberProfileLoading = false;
        renderMemberProfileView();
      }
    }
  }

  function openTeammateProfile(userId) {
    if (!isAuthenticated()) return;
    const cleanId = String(userId || '').trim();
    if (!cleanId || cleanId === state.user?.id) {
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'profile');
      return;
    }
    const curState = globalThis.JPWorkspaceRouter?.getState?.();
    if (curState?.section && curState.section !== 'member-profile') {
      state.memberProfileReturnRoute = { desk: curState.desk || 'chat', section: curState.section };
    }
    setMemberProfileUserId(cleanId);
    state.memberProfileWindow = 'all';
    globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'member-profile', true);
  }

  async function loadProfileStats({ silent = false } = {}) {
    if (!isAuthenticated() || typeof globalThis.fetch !== 'function') return null;
    state.profileLoading = true;
    if (!silent) renderProfileView();
    try {
      const res = await requestJson('/api/auth?view=profile-stats', {
        method: 'GET',
        cache: 'no-store',
      });
      const data = res.data;
      if (res.ok && data?.ok) {
        state.profileStats = data;
      }
      return state.profileStats;
    } catch {
      return state.profileStats;
    } finally {
      state.profileLoading = false;
      renderProfileView();
    }
  }

  function setProfileNicknameStatus(msg = '', tone = 'ok') {
    const statusEl = el('profile-nickname-status');
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.classList?.toggle?.('is-error', tone === 'error');
  }

  async function saveNickname(rawValue) {
    if (!isAuthenticated() || typeof globalThis.fetch !== 'function') return false;
    const cleaned = String(rawValue ?? '').replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
    if (cleaned && (cleaned.length < 2 || cleaned.length > 32)) {
      setProfileNicknameStatus('Nickname must be 2 to 32 characters.', 'error');
      el('profile-nickname-input')?.focus?.();
      return false;
    }

    const saveBtn = el('profile-nickname-save-btn');
    const clearBtn = el('profile-nickname-clear-btn');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }
    if (clearBtn) clearBtn.disabled = true;
    setProfileNicknameStatus('');

    try {
      const res = await requestJson('/api/auth', {
        method: 'POST',
        body: {
          action: 'update-profile',
          nickname: cleaned || null,
        },
      });
      const data = res.data;
      if (!res.ok || !data.user) {
        setProfileNicknameStatus(data.error || 'Unable to save nickname right now.', 'error');
        return false;
      }

      state.user = { ...state.user, ...data.user };
      saveAuthHint(state.user);
      syncLockAndTopbarUI();
      if (state.profileStats?.profile) {
        state.profileStats.profile = {
          ...state.profileStats.profile,
          nickname: state.user.nickname || null,
          publicName: state.user.publicName || state.user.nickname || state.user.displayName,
        };
      }
      renderProfileView();
      setProfileNicknameStatus(
        state.user.nickname
          ? 'Nickname saved. Now shown on Testimonials & Online Now.'
          : 'Nickname cleared. Showing full name publicly.'
      );
      globalThis.JPUsage?.refresh?.();
      if (state.testimonialsLoaded) {
        loadTestimonials();
      }
      return true;
    } catch {
      setProfileNicknameStatus('Network error while saving nickname.', 'error');
      return false;
    } finally {
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Save Nickname'; }
      if (clearBtn) clearBtn.disabled = false;
    }
  }

  function bindEvents() {
    if (state.initialized) return;
    state.initialized = true;

    el('auth-tab-login')?.addEventListener('click', () => setAuthTab('login', { focus: true }));
    el('auth-tab-register')?.addEventListener('click', () => setAuthTab('register', { focus: true }));

    el('auth-login-form')?.addEventListener('submit', handleLoginSubmit);
    el('auth-register-form')?.addEventListener('submit', handleRegisterSubmit);
    bindPasswordToggle('auth-login-pw-toggle', 'auth-login-password');
    bindPasswordToggle('auth-reg-pw-toggle', 'auth-reg-password');

    el('auth-public-home')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'home'));
    el('auth-public-bank')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'bank'));
    el('auth-public-bankdir')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'bank-directory'));

    el('topbar-login-btn')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'login'));
    el('desk-admin-btn')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'admin'));
    el('topbar-account-btn')?.addEventListener('click', toggleAccountPopover);
    el('topbar-profile-btn')?.addEventListener('click', () => {
      closeAccountPopover();
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'profile');
    });
    el('member-profile-back-btn')?.addEventListener('click', () => {
      const ret = state.memberProfileReturnRoute;
      if (ret && ret.section && ret.section !== 'member-profile') {
        globalThis.JPWorkspaceRouter?.routeTo?.(ret.desk || 'chat', ret.section);
      } else {
        globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'profile');
      }
    });
    el('member-profile-refresh-btn')?.addEventListener('click', () => {
      loadMemberProfileStats();
    });
    el('member-timeframe-tabs')?.addEventListener('click', e => {
      const btn = e.target?.closest?.('[data-member-window]');
      if (!btn) return;
      setMemberProfileTimeframe(btn.dataset?.memberWindow || btn.getAttribute?.('data-member-window') || 'all');
    });
    el('testimonial-name-mode')?.addEventListener('change', updateTestimonialNamePreview);
    el('testimonial-nickname-input')?.addEventListener('input', e => {
      if (e?.target?.dataset) e.target.dataset.userDirty = '1';
      updateTestimonialNamePreview();
    });
    el('testimonial-fullname-input')?.addEventListener('input', e => {
      if (e?.target?.dataset) e.target.dataset.userDirty = '1';
      updateTestimonialNamePreview();
    });
    el('profile-hero-avatar')?.addEventListener('click', () => {
      openAvatarPickerModal(el('profile-hero-avatar'));
    });
    el('profile-change-avatar-btn')?.addEventListener('click', () => {
      openAvatarPickerModal(el('profile-change-avatar-btn'));
    });
    el('profile-refresh-btn')?.addEventListener('click', () => {
      loadProfileStats();
    });
    el('profile-nickname-form')?.addEventListener('submit', e => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      saveNickname(el('profile-nickname-input')?.value || '');
    });
    el('profile-nickname-clear-btn')?.addEventListener('click', () => {
      if (el('profile-nickname-input')) el('profile-nickname-input').value = '';
      saveNickname('');
    });
    el('profile-timeframe-tabs')?.addEventListener('click', e => {
      const btn = e.target?.closest?.('[data-profile-window]');
      if (!btn) return;
      setProfileTimeframe(btn.dataset?.profileWindow || btn.getAttribute?.('data-profile-window') || 'all');
    });
    el('profile-daily-goal-input')?.addEventListener('change', e => {
      const saved = saveDailyGoal(e?.target?.value);
      if (e?.target) e.target.value = String(saved);
      renderProfileView();
    });
    el('profile-fav-notes')?.addEventListener('click', e => {
      const chip = e.target?.closest?.('[data-profile-jump-note]');
      const noteId = chip?.dataset?.profileJumpNote || chip?.getAttribute?.('data-profile-jump-note');
      if (!noteId) return;
      globalThis.JPWorkspaceRouter?.routeTo?.('phone', 'notes');
      setTimeout(() => {
        globalThis.JPWorkspaceRouter?.selectEpicNote?.(noteId);
      }, 40);
    });
    el('profile-fav-scripts')?.addEventListener('click', e => {
      const chip = e.target?.closest?.('[data-profile-jump-script]');
      const scriptId = chip?.dataset?.profileJumpScript || chip?.getAttribute?.('data-profile-jump-script');
      if (!scriptId) return;
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'payoff');
      setTimeout(() => {
        globalThis.JPWorkspaceRouter?.setChatActiveScript?.(scriptId);
      }, 40);
    });
    el('welcome-back-profile-btn')?.addEventListener('click', () => {
      hideWelcomeBackToast();
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'profile');
    });
    el('welcome-back-close-btn')?.addEventListener('click', hideWelcomeBackToast);
    el('topbar-customize-avatar-btn')?.addEventListener('click', () => {
      openAvatarPickerModal(el('topbar-account-btn'));
    });
    el('topbar-choose-desk-btn')?.addEventListener('click', () => {
      openDeskChooserModal();
    });
    el('topbar-phone-tour-btn')?.addEventListener('click', () => {
      startPhoneDeskTour({ force: true });
    });
    el('phone-tour-replay-btn')?.addEventListener('click', () => {
      startPhoneDeskTour({ force: true });
    });
    el('topbar-account-admin-btn')?.addEventListener('click', () => {
      closeAccountPopover();
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'admin');
    });
    el('topbar-logout-btn')?.addEventListener('click', logout);

    el('desk-chooser-close')?.addEventListener('click', closeDeskChooserModal);
    el('desk-chooser-modal')?.addEventListener('click', e => {
      if (e.target === el('desk-chooser-modal')) {
        closeDeskChooserModal();
      }
    });
    el('desk-choice-chat-btn')?.addEventListener('click', () => chooseDesk('chat'));
    el('desk-choice-phone-btn')?.addEventListener('click', () => chooseDesk('phone'));

    el('phone-tour-close-btn')?.addEventListener('click', () => closePhoneDeskTour({ dismissForever: false }));
    el('phone-tour-dismiss-forever-btn')?.addEventListener('click', () => closePhoneDeskTour({ dismissForever: true }));
    el('phone-tour-prev-btn')?.addEventListener('click', prevPhoneTourStep);
    el('phone-tour-next-btn')?.addEventListener('click', nextPhoneTourStep);
    el('phone-tour-dots')?.addEventListener('click', e => {
      const dotBtn = e.target?.closest?.('[data-tour-idx]');
      if (!dotBtn || !state.phoneTourOpen) return;
      const idx = Number(dotBtn.dataset?.tourIdx ?? dotBtn.getAttribute?.('data-tour-idx'));
      if (Number.isInteger(idx) && idx >= 0 && idx < PHONE_TOUR_STEPS.length) {
        state.phoneTourStepIndex = idx;
        renderPhoneTourStep();
      }
    });

    el('avatar-modal-close')?.addEventListener('click', () => closeAvatarPickerModal({ restoreFocus: true }));
    el('avatar-modal-cancel')?.addEventListener('click', () => closeAvatarPickerModal({ restoreFocus: true }));
    el('avatar-modal-save')?.addEventListener('click', saveSelectedAvatar);
    el('avatar-reset-initials-btn')?.addEventListener('click', () => {
      selectStagedAvatar(null);
    });
    el('avatar-picker-modal')?.addEventListener('click', e => {
      if (e.target === el('avatar-picker-modal')) {
        closeAvatarPickerModal({ restoreFocus: true });
      }
    });
    el('avatar-picker-grid')?.addEventListener('click', e => {
      const card = e.target?.closest?.('[data-avatar-key]');
      if (!card) return;
      selectStagedAvatar(card.dataset?.avatarKey || card.getAttribute?.('data-avatar-key') || '');
    });
    el('avatar-picker-grid')?.addEventListener('keydown', e => {
      const card = e.target?.closest?.('[data-avatar-key]');
      if (!card) return;
      const key = card.dataset?.avatarKey || card.getAttribute?.('data-avatar-key') || '';
      const idx = AVATAR_CATALOG.findIndex(item => item.key === key);
      if (idx === -1) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault?.();
        const nextItem = AVATAR_CATALOG[(idx + 1) % AVATAR_CATALOG.length];
        selectStagedAvatar(nextItem.key, { focusCard: true });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault?.();
        const prevItem = AVATAR_CATALOG[(idx - 1 + AVATAR_CATALOG.length) % AVATAR_CATALOG.length];
        selectStagedAvatar(prevItem.key, { focusCard: true });
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault?.();
        selectStagedAvatar(key, { focusCard: true });
      }
    });

    el('admin-manage-user-close')?.addEventListener('click', closeAdminManageUserModal);
    el('admin-manage-user-backdrop')?.addEventListener('click', closeAdminManageUserModal);

    el('formatter-ice-preview')?.addEventListener('click', () => {
      if (!isAdmin()) return;
      const afk = globalThis.JPHolidayAFK;
      const current = afk?.getState?.();
      if (current?.active && current.scope === 'formatter' && current.lockedUntilEsc) afk.dismiss();
      else afk?.preview?.(0, { scope: 'formatter', lockUntilEsc: true });
    });

    el('admin-holiday-qa-actions')?.addEventListener('click', e => {
      if (state.user?.role !== 'admin') return;
      const stopBtn = e.target?.closest?.('[data-holiday-qa-stop]');
      if (stopBtn) {
        globalThis.JPHolidayAFK?.dismiss?.();
        return;
      }
      const actBtn = e.target?.closest?.('[data-holiday-qa-act]');
      if (!actBtn) return;
      const actIdx = Number(actBtn.dataset?.holidayQaAct ?? actBtn.getAttribute?.('data-holiday-qa-act'));
      if (Number.isInteger(actIdx) && actIdx >= 0 && actIdx <= 3) {
        globalThis.JPHolidayAFK?.preview?.(actIdx, { lockUntilEsc: true });
      }
    });

    el('admin-ustats-close')?.addEventListener('click', closeAdminUserStatsModal);
    el('admin-ustats-backdrop')?.addEventListener('click', closeAdminUserStatsModal);
    el('admin-ustats-tabs')?.addEventListener('click', e => {
      const btn = e.target?.closest?.('[data-ustats-window]');
      if (!btn) return;
      setAdminUserStatsWindow(btn.dataset?.ustatsWindow || btn.getAttribute?.('data-ustats-window') || 'all');
    });

    el('admin-manage-avatar-grid')?.addEventListener('click', e => {
      const tile = e.target?.closest?.('[data-manage-avatar]');
      if (!tile) return;
      managedAdminAvatarKey = tile.dataset.manageAvatar || null;
      renderAdminManageAvatarGrid();
    });

    el('admin-manage-toggle-pw')?.addEventListener('click', () => {
      const pwInput = el('admin-manage-new-password');
      if (!pwInput) return;
      const show = pwInput.type === 'password';
      pwInput.type = show ? 'text' : 'password';
      if (el('admin-manage-toggle-pw')) el('admin-manage-toggle-pw').textContent = show ? 'Hide' : 'Show';
    });

    el('admin-manage-profile-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      if (!managedAdminUserId) return;
      const displayName = String(el('admin-manage-name')?.value || '').trim();
      const role = String(el('admin-manage-role')?.value || 'agent');
      const agentType = el('admin-manage-agent-type') ? String(el('admin-manage-agent-type').value || '').trim() : undefined;
      const saveBtn = el('admin-manage-save-profile-btn');
      if (displayName.length < 2 || displayName.length > 60) {
        setAdminManageAlert('Display name must be between 2 and 60 characters.', 'error');
        return;
      }
      setAdminManageAlert('');
      if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: {
            action: 'admin-edit-user',
            userId: managedAdminUserId,
            displayName,
            role,
            avatarKey: managedAdminAvatarKey,
            ...(agentType !== undefined ? { agentType: agentType || null } : {}),
          },
        });
        const data = res.data;
        if (!res.ok) {
          setAdminManageAlert(data.error || 'Could not update user profile.', 'error');
          return;
        }
        setAdminManageAlert('User profile updated.', 'success');
        if (managedAdminUserId === state.user?.id && data.user) {
          state.user = { ...state.user, ...data.user };
          saveAuthHint(state.user);
          syncAuthChrome();
        }
        await loadAdminDashboard();
      } catch {
        setAdminManageAlert('Network error while saving profile.', 'error');
      } finally {
        if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Save Profile Changes'; }
      }
    });

    el('admin-manage-password-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      if (!managedAdminUserId) return;
      const newPassword = String(el('admin-manage-new-password')?.value || '');
      const btn = el('admin-manage-reset-pw-btn');
      if (newPassword.length < 8) {
        setAdminManageAlert('New password must be at least 8 characters.', 'error');
        return;
      }
      setAdminManageAlert('');
      if (btn) { btn.disabled = true; btn.textContent = 'Updating...'; }
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: {
            action: 'admin-reset-password',
            userId: managedAdminUserId,
            newPassword,
          },
        });
        const data = res.data;
        if (!res.ok) {
          setAdminManageAlert(data.error || 'Could not reset user password.', 'error');
          return;
        }
        if (el('admin-manage-new-password')) el('admin-manage-new-password').value = '';
        setAdminManageAlert('Password updated successfully.', 'success');
      } catch {
        setAdminManageAlert('Network error while updating password.', 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Change Password'; }
      }
    });

    el('admin-manage-timeout-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      if (!managedAdminUserId) return;
      const scope = el('admin-manage-timeout-scope')?.value || 'chat';
      const durationValue = Number(el('admin-manage-timeout-value')?.value || 1);
      const durationUnit = el('admin-manage-timeout-unit')?.value || 'hour';
      const reason = String(el('admin-manage-timeout-reason')?.value || '').trim();
      const btn = el('admin-manage-apply-timeout-btn');
      if (!Number.isFinite(durationValue) || durationValue < 1 || durationValue > 365) {
        setAdminManageAlert('Duration must be between 1 and 365.', 'error');
        return;
      }
      setAdminManageAlert('');
      if (btn) { btn.disabled = true; btn.textContent = 'Applying...'; }
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: {
            action: 'admin-set-timeout',
            userId: managedAdminUserId,
            scope,
            durationValue,
            durationUnit,
            reason,
          },
        });
        const data = res.data;
        if (!res.ok) {
          setAdminManageAlert(data.error || 'Could not apply desk timeout.', 'error');
          return;
        }
        setAdminManageAlert(`Timed out from ${formatTimeoutScopeLabel(scope)} for ${formatTimeoutDurationLabel(durationValue, durationUnit)}.`, 'success');
        await loadAdminDashboard();
        openAdminManageUserModal(managedAdminUserId);
      } catch {
        setAdminManageAlert('Network error while applying timeout.', 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Apply Timeout'; }
      }
    });

    el('admin-manage-clear-timeout-btn')?.addEventListener('click', async () => {
      if (!managedAdminUserId) return;
      const btn = el('admin-manage-clear-timeout-btn');
      if (btn) { btn.disabled = true; btn.textContent = 'Clearing...'; }
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: {
            action: 'admin-set-timeout',
            userId: managedAdminUserId,
            clear: true,
          },
        });
        const data = res.data;
        if (!res.ok) {
          setAdminManageAlert(data.error || 'Could not clear timeout.', 'error');
          return;
        }
        setAdminManageAlert('Desk timeout cleared.', 'success');
        await loadAdminDashboard();
        openAdminManageUserModal(managedAdminUserId);
      } catch {
        setAdminManageAlert('Network error while clearing timeout.', 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Clear Timeout'; }
      }
    });

    async function handleAdminSecurityAction(action, extraBody = {}, successMsg = 'Security settings updated.') {
      if (!managedAdminUserId) return;
      setAdminManageAlert('');
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: { action, userId: managedAdminUserId, ...extraBody },
        });
        const data = res.data;
        if (!res.ok) {
          setAdminManageAlert(data.error || 'Could not update user security settings.', 'error');
          return;
        }
        await loadAdminDashboard();
        openAdminManageUserModal(managedAdminUserId);
        setAdminManageAlert(successMsg, 'success');
      } catch {
        setAdminManageAlert('Network error updating user security settings.', 'error');
      }
    }

    el('admin-manage-toggle-iplock-btn')?.addEventListener('click', () => {
      const nextEnabled = el('admin-manage-toggle-iplock-btn')?.dataset?.nextEnabled === 'true';
      handleAdminSecurityAction(
        'admin-toggle-ip-lock',
        { enabled: nextEnabled },
        nextEnabled ? 'IP Lock enabled for this account.' : 'IP Lock disabled for this account.'
      );
    });
    el('admin-manage-reset-ip-btn')?.addEventListener('click', () => {
      handleAdminSecurityAction(
        'admin-reset-trusted-ip',
        {},
        'Trusted IP cleared. This user can now sign in from their new network.'
      );
    });
    el('admin-manage-force-logout-btn')?.addEventListener('click', () => {
      handleAdminSecurityAction(
        'admin-force-logout',
        {},
        'Active session revoked. This user will be signed out immediately.'
      );
    });

    el('desk-timeout-close-btn')?.addEventListener('click', closeDeskTimeoutModal);
    el('desk-timeout-backdrop')?.addEventListener('click', closeDeskTimeoutModal);

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          syncLiveAccessState();
        }
      });
    }

    el('admin-manage-delete-user-btn')?.addEventListener('click', async () => {
      if (!managedAdminUserId) return;
      const btn = el('admin-manage-delete-user-btn');
      if (!managedDeleteConfirmArmed) {
        managedDeleteConfirmArmed = true;
        if (btn) btn.textContent = 'Confirm Remove';
        setAdminManageAlert('Click "Confirm Remove" again to permanently delete this user.', 'error');
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = 'Removing...'; }
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: { action: 'delete-user', userId: managedAdminUserId },
        });
        const data = res.data;
        if (!res.ok) {
          managedDeleteConfirmArmed = false;
          if (btn) btn.textContent = 'Remove User';
          setAdminManageAlert(data.error || 'Could not remove user.', 'error');
          return;
        }
        closeAdminManageUserModal();
        await loadAdminDashboard();
      } catch {
        setAdminManageAlert('Network error while removing user.', 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('click', e => {
        const wrap = el('topbar-account-wrap');
        const pop = el('topbar-account-popover');
        if (wrap && pop && !pop.hidden && !wrap.contains(e.target)) {
          closeAccountPopover();
        }
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          if (isUpdatePopupOpen()) {
            e.preventDefault?.();
            closeUpdatePopup({ markSeen: true });
          } else if (managedAdminUserId) {
            closeAdminManageUserModal();
          } else if (state.phoneTourOpen) {
            closePhoneDeskTour({ dismissForever: false });
          } else if (state.deskChooserOpen) {
            closeDeskChooserModal();
          } else if (state.avatarModalOpen) {
            closeAvatarPickerModal({ restoreFocus: true });
          } else {
            closeAccountPopover();
          }
        } else if (state.phoneTourOpen && e.key === 'ArrowRight') {
          e.preventDefault?.();
          nextPhoneTourStep();
        } else if (state.phoneTourOpen && e.key === 'ArrowLeft') {
          e.preventDefault?.();
          prevPhoneTourStep();
        }
      });
    }

    el('admin-tab-analytics')?.addEventListener('click', () => setAdminTab('analytics'));
    el('admin-tab-live')?.addEventListener('click', () => setAdminTab('live'));
    el('admin-tab-invites')?.addEventListener('click', () => setAdminTab('invites'));
    el('admin-tab-users')?.addEventListener('click', () => setAdminTab('users'));
    el('admin-tab-updates')?.addEventListener('click', () => setAdminTab('updates'));
    el('admin-refresh-btn')?.addEventListener('click', loadAdminDashboard);
    el('admin-live-refresh-btn')?.addEventListener('click', () => {
      renderAdminLiveFloor();
      globalThis.JPUsage?.refresh?.();
    });
    el('admin-banner-form')?.addEventListener('submit', handleCreateBannerSubmit);
    el('admin-banner-clear-btn')?.addEventListener('click', handleClearBannerClick);
    el('admin-mobile-companion-btn')?.addEventListener('click', () => {
      setAdminMobileCompanion(!state.adminMobileCompanion);
    });
    el('admin-mobile-companion-exit')?.addEventListener('click', () => {
      setAdminMobileCompanion(false);
    });
    el('live-announcement-dismiss-btn')?.addEventListener('click', dismissLiveAnnouncement);
    el('admin-create-invite-form')?.addEventListener('submit', handleCreateInviteSubmit);
    el('admin-create-update-form')?.addEventListener('submit', handleCreateUpdateSubmit);

    el('updates-refresh-btn')?.addEventListener('click', () => loadUpdates().then(() => markUpdatesSeen()));
    el('updates-open-admin-btn')?.addEventListener('click', () => {
      setAdminTab('updates');
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'admin');
    });

    el('updates-feed-list')?.addEventListener('click', async e => {
      if (!isAdmin()) return;
      const btn = e.target?.closest?.('[data-update-action]');
      if (!btn) return;
      const action = btn.dataset.updateAction;
      const updateId = Number(btn.dataset.updateId);
      if (action === 'edit-update' && updateId > 0) {
        state.editingUpdateId = updateId;
        renderUpdatesFeed();
        return;
      }
      if (action === 'cancel-edit') {
        state.editingUpdateId = null;
        renderUpdatesFeed();
        return;
      }
      if (action === 'delete-update' && updateId > 0) {
        btn.disabled = true;
        try {
          const res = await requestJson('/api/admin', {
            method: 'POST',
            body: { action: 'delete-update', updateId },
          });
          if (res.ok) {
            state.editingUpdateId = null;
            await Promise.all([loadUpdates({ silent: false }), loadAdminDashboard()]);
          }
        } finally {
          btn.disabled = false;
        }
      }
    });

    el('updates-feed-list')?.addEventListener('submit', async e => {
      if (!isAdmin()) return;
      const form = e.target?.closest?.('.updates-inline-edit-form');
      if (!form) return;
      e.preventDefault();
      const updateId = Number(form.dataset.editUpdateId);
      if (!updateId) return;
      const title = String(form.querySelector('[name="title"]')?.value || '').trim();
      const versionTag = String(form.querySelector('[name="versionTag"]')?.value || '').trim();
      const category = String(form.querySelector('[name="category"]')?.value || 'feature').trim().toLowerCase();
      const summary = String(form.querySelector('[name="summary"]')?.value || '').trim();
      const isPinned = Boolean(form.querySelector('[name="isPinned"]')?.checked);
      const errEl = form.querySelector('.updates-inline-error');
      const saveBtn = form.querySelector('button[type="submit"]');
      const showErr = msg => {
        if (!errEl) return;
        errEl.textContent = msg || '';
        errEl.hidden = !msg;
      };
      if (title.length < 3 || title.length > 140) {
        showErr('Headline must be 3-140 characters.');
        return;
      }
      if (summary.length < 10 || summary.length > 2000) {
        showErr('Summary must be 10-2000 characters.');
        return;
      }
      showErr('');
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
      }
      try {
        const res = await requestJson('/api/admin', {
          method: 'POST',
          body: { action: 'edit-update', updateId, title, versionTag, category, summary, isPinned },
        });
        const data = res.data;
        if (!res.ok) {
          showErr(data.error || 'Could not save changes.');
          return;
        }
        state.editingUpdateId = null;
        await Promise.all([loadUpdates({ silent: false }), loadAdminDashboard()]);
      } catch {
        showErr('Network error while saving update.');
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Changes';
        }
      }
    });

    el('update-popup-close-btn')?.addEventListener('click', () => {
      closeUpdatePopup({ markSeen: true });
    });

    el('update-popup-view-all-btn')?.addEventListener('click', () => {
      if (!closeUpdatePopup({ markSeen: true })) return;
      closeDeskChooserModal();
      globalThis.JPWorkspaceRouter?.routeTo?.('phone', 'updates');
    });

    el('testimonials-signin-btn')?.addEventListener('click', () => {
      state.pendingRoute = { desk: 'phone', section: 'testimonials' };
      globalThis.JPWorkspaceRouter?.routeTo?.('phone', 'login');
    });

    el('testimonials-form')?.addEventListener('submit', handleTestimonialSubmit);
    el('testimonials-edit-btn')?.addEventListener('click', startEditingTestimonial);
    el('testimonial-cancel-edit-btn')?.addEventListener('click', cancelEditingTestimonial);
    bindTestimonialBadgeEvents(el('testimonials-list'));

    el('testimonial-feedback-input')?.addEventListener('input', e => {
      const len = String(e.target?.value || '').length;
      if (el('testimonial-char-count')) el('testimonial-char-count').textContent = `(${len} / 800)`;
    });

    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('#testimonial-star-picker .testimonial-star-btn').forEach(btn => {
        btn.addEventListener('click', () => setTestimonialRating(Number(btn.dataset.star || 0)));
      });
      document.querySelectorAll('#testimonials-filter-pills .testimonials-filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          state.testimonialsFeatureFilter = pill.dataset.featureFilter || 'all';
          document.querySelectorAll('#testimonials-filter-pills .testimonials-filter-pill').forEach(p => p.classList.toggle('active', p === pill));
          renderTestimonials();
        });
      });
    }

    el('admin-copy-invite-code')?.addEventListener('click', async () => {
      const code = el('admin-new-invite-banner')?.dataset?.code || el('admin-new-invite-code')?.textContent || '';
      const ok = await copyTextToClipboard(code);
      const btn = el('admin-copy-invite-code');
      if (btn) {
        btn.textContent = ok ? 'Copied Code!' : 'Copy Code';
        setTimeout(() => { btn.textContent = 'Copy Code'; }, 1600);
      }
    });

    el('admin-copy-invite-link')?.addEventListener('click', async () => {
      const code = el('admin-new-invite-banner')?.dataset?.code || el('admin-new-invite-code')?.textContent || '';
      const ok = await copyTextToClipboard(buildInviteShareUrl(code));
      const btn = el('admin-copy-invite-link');
      if (btn) {
        btn.textContent = ok ? 'Copied Link!' : 'Copy Invite Link';
        setTimeout(() => { btn.textContent = 'Copy Invite Link'; }, 1600);
      }
    });

    el('admin-dismiss-invite-banner')?.addEventListener('click', () => {
      if (el('admin-new-invite-banner')) el('admin-new-invite-banner').hidden = true;
    });

    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('#admin-panel-invites .admin-filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          state.inviteFilter = pill.dataset.inviteFilter || 'all';
          document.querySelectorAll('#admin-panel-invites .admin-filter-pill').forEach(p => p.classList.toggle('active', p === pill));
          renderInvitesTable();
        });
      });

      document.querySelectorAll('#updates-filter-pills .updates-filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          state.updateFilter = pill.dataset.updateFilter || 'all';
          document.querySelectorAll('#updates-filter-pills .updates-filter-pill').forEach(p => p.classList.toggle('active', p === pill));
          renderUpdatesFeed();
        });
      });
    }

    el('admin-user-search')?.addEventListener('input', e => {
      state.userSearch = String(e.target?.value || '');
      renderUsersTable();
    });

    el('adminview')?.addEventListener('click', handleAdminActionClick);
  }

  function init() {
    bindEvents();
    if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

    syncLockAndTopbarUI();

    const invite = parseInviteFromUrl();
    if (invite) {
      onViewShown('login');
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'login', false);
    }

    initSession();
  }

  let workspaceSyncTimer = null;
  let pendingWorkspacePrefs = {};

  async function flushWorkspacePrefs() {
    if (!isAuthenticated() || !isAuthEnforced()) return false;
    const payload = { ...pendingWorkspacePrefs };
    pendingWorkspacePrefs = {};
    if (Object.keys(payload).length === 0) return false;
    try {
      const res = await requestJson('/api/auth', {
        method: 'POST',
        body: { action: 'save-workspace-prefs', workspacePrefs: payload },
      });
      const data = res.data;
      if (res.ok && data.workspacePrefs && state.user) {
        state.user.workspacePrefs = data.workspacePrefs;
        return true;
      }
    } catch { }
    return false;
  }

  function saveWorkspacePrefs(partialPrefs, { immediate = false } = {}) {
    if (!partialPrefs || typeof partialPrefs !== 'object') return;
    if (!isAuthenticated() || !isAuthEnforced()) return;
    Object.assign(pendingWorkspacePrefs, partialPrefs);
    if (workspaceSyncTimer) clearTimeout(workspaceSyncTimer);
    if (immediate) {
      flushWorkspacePrefs();
      return;
    }
    workspaceSyncTimer = setTimeout(() => {
      workspaceSyncTimer = null;
      flushWorkspacePrefs();
    }, 500);
  }

  const api = {
    PUBLIC_SECTIONS,
    PRIVATE_SECTIONS,
    ADMIN_SECTIONS,
    TOOL_META,
    AVATAR_CATALOG,
    PHONE_TOUR_STEPS,
    isAuthEnforced,
    isAuthenticated,
    isAdmin,
    isSessionResolved,
    isSessionPending,
    isPrivateSection,
    isAdminSection,
    canAccessSection,
    getActiveDeskTimeout,
    openDeskTimeoutModal,
    closeDeskTimeoutModal,
    enforceActiveDeskTimeoutOnCurrentView,
    syncLiveAccessState,
    setPendingRoute,
    consumePendingRoute,
    clearPendingRoute,
    showAccessNotice,
    parseInviteFromUrl,
    setAuthTab,
    setAdminTab,
    syncLockAndTopbarUI,
    syncAuthViewShell,
    openAvatarPickerModal,
    closeAvatarPickerModal,
    saveAvatarSelection: saveSelectedAvatar,
    openDeskChooserModal,
    closeDeskChooserModal,
    chooseDesk,
    startPhoneDeskTour,
    nextPhoneTourStep,
    prevPhoneTourStep,
    closePhoneDeskTour,
    isPhoneTourDismissed,
    setPhoneTourDismissed,
    readAuthHint,
    saveAuthHint,
    clearAuthHint,
    onViewShown,
    initSession,
    loadProfileStats,
    renderProfileView,
    setProfileTimeframe,
    openTeammateProfile,
    setMemberProfileUserId,
    loadMemberProfileStats,
    renderMemberProfileView,
    setMemberProfileTimeframe,
    saveNickname,
    showWelcomeBackToast,
    hideWelcomeBackToast,
    loadAdminDashboard,
    renderAdminDashboard,
    openAdminUserStatsModal,
    closeAdminUserStatsModal,
    setAdminUserStatsWindow,
    renderAdminUserStatsModal,
    renderAdminLiveFloor,
    renderLiveAnnouncementBanner,
    dismissLiveAnnouncement,
    setAdminMobileCompanion,
    onPresenceSnapshot: snapshot => renderAdminLiveFloor(snapshot),
    loadUpdates,
    renderUpdatesFeed,
    markUpdatesSeen,
    openUpdatePopup,
    closeUpdatePopup,
    maybeShowUnreadUpdatePopup,
    loadTestimonials,
    renderTestimonials,
    setTestimonialRating,
    startEditingTestimonial,
    cancelEditingTestimonial,
    handleTestimonialSubmit,
    saveWorkspacePrefs,
    flushWorkspacePrefs,
    trackEvent,
    logout,
    init,
    getState: () => state,
    setTestState: patch => {
      Object.assign(state, patch);
      if (state.authenticated && state.user?.workspacePrefs) {
      globalThis.JPWorkspaceCloudSync?.hydrate?.(state.user.workspacePrefs, state.user.id);
    }

    syncLockAndTopbarUI();
      syncAuthViewShell();
    },
  };

  syncLockAndTopbarUI();
  syncAuthViewShell();

  globalThis.JPAuth = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
